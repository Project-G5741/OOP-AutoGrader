package com.eiu.capstone.sandboxrunner.docker;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.List;
import java.util.concurrent.TimeUnit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

public final class DockerCommand {

    private static final Logger log = LoggerFactory.getLogger(DockerCommand.class);

    private DockerCommand() {}

    /**
     * Stream host files into a container path via tar. Prefer this over {@code docker cp},
     * which cannot write into a tmpfs under a read-only rootfs.
     */
    public static void copyToContainer(Path hostSource, String containerId, String containerPath)
            throws IOException, InterruptedException {
        run(List.of("docker", "exec", containerId, "mkdir", "-p", containerPath), 30);
        pipeTarIntoContainer(hostSource, containerId, containerPath);
    }

    public static Process startWorkerExec(String containerId) throws IOException {
        List<String> command = List.of(
                "docker", "exec", "-i", containerId,
                "java",
                "-Xmx64m",
                "-XX:MaxMetaspaceSize=48m",
                "-XX:+ExitOnOutOfMemoryError",
                "-jar", "/opt/worker/worker.jar");
        return new ProcessBuilder(command).start();
    }

    private static void pipeTarIntoContainer(Path hostSource, String containerId, String containerPath)
            throws IOException, InterruptedException {
        String sourceDir = hostSource.toAbsolutePath().normalize().toString();
        Process create = new ProcessBuilder("tar", "-C", sourceDir, "-c", ".")
                .start();
        Process extract = new ProcessBuilder(
                "docker", "exec", "-i", containerId, "tar", "-x", "-C", containerPath)
                .start();

        ByteArrayOutputStream createErr = new ByteArrayOutputStream();
        ByteArrayOutputStream extractErr = new ByteArrayOutputStream();
        ByteArrayOutputStream extractOut = new ByteArrayOutputStream();
        Thread createErrDrain = drainAsync(create.getErrorStream(), createErr);
        Thread extractErrDrain = drainAsync(extract.getErrorStream(), extractErr);
        Thread extractOutDrain = drainAsync(extract.getInputStream(), extractOut);

        IOException pipeFailure = null;
        try (InputStream in = create.getInputStream();
             OutputStream out = extract.getOutputStream()) {
            in.transferTo(out);
        } catch (IOException e) {
            pipeFailure = e;
            create.destroyForcibly();
            extract.destroyForcibly();
        }

        boolean createDone = create.waitFor(120, TimeUnit.SECONDS);
        boolean extractDone = extract.waitFor(120, TimeUnit.SECONDS);
        createErrDrain.join(1000);
        extractErrDrain.join(1000);
        extractOutDrain.join(1000);

        if (!createDone) {
            create.destroyForcibly();
            throw new IOException("tar create timed out for " + sourceDir);
        }
        if (!extractDone) {
            extract.destroyForcibly();
            throw new IOException("docker exec tar extract timed out for container " + containerId);
        }

        String createErrText = text(createErr);
        String extractErrText = text(extractErr);
        if (create.exitValue() != 0) {
            log.warn("tar create failed ({}): source={} stderr={}", create.exitValue(), sourceDir, createErrText);
            throw new IOException("tar create failed (" + create.exitValue() + ")"
                    + (createErrText.isEmpty() ? "" : ": " + createErrText));
        }
        if (extract.exitValue() != 0) {
            log.warn("docker exec tar extract failed ({}): container={} path={} stderr={} stdout={}",
                    extract.exitValue(), containerId, containerPath, extractErrText, text(extractOut));
            throw new IOException("docker exec tar extract failed (" + extract.exitValue() + ")"
                    + (extractErrText.isEmpty() ? "" : ": " + extractErrText));
        }
        if (pipeFailure != null) {
            log.warn("tar pipe into container {} failed: {}", containerId, pipeFailure.getMessage());
            throw pipeFailure;
        }
    }

    private static void run(List<String> command, int timeoutSeconds) throws IOException, InterruptedException {
        Process process = new ProcessBuilder(command).start();
        ByteArrayOutputStream stdout = new ByteArrayOutputStream();
        ByteArrayOutputStream stderr = new ByteArrayOutputStream();
        Thread outDrain = drainAsync(process.getInputStream(), stdout);
        Thread errDrain = drainAsync(process.getErrorStream(), stderr);
        boolean finished = process.waitFor(timeoutSeconds, TimeUnit.SECONDS);
        if (!finished) {
            process.destroyForcibly();
            outDrain.join(1000);
            errDrain.join(1000);
            log.warn("docker command timed out: {} stderr={}", command, text(stderr));
            throw new IOException("docker command timed out: " + command
                    + (text(stderr).isEmpty() ? "" : " stderr: " + text(stderr)));
        }
        outDrain.join(1000);
        errDrain.join(1000);
        if (process.exitValue() != 0) {
            String err = text(stderr);
            String out = text(stdout);
            log.warn("docker command failed ({}): {} stderr={} stdout={}",
                    process.exitValue(), command, err, out);
            throw new IOException("docker command failed (" + process.exitValue() + "): " + command
                    + (err.isEmpty() ? "" : " stderr: " + err));
        }
    }

    private static Thread drainAsync(InputStream stream, ByteArrayOutputStream sink) {
        Thread thread = new Thread(() -> {
            byte[] buffer = new byte[4096];
            try {
                int read;
                while ((read = stream.read(buffer)) != -1) {
                    if (sink != null) {
                        sink.write(buffer, 0, read);
                    }
                }
            } catch (IOException ignored) {
                // process closed
            }
        }, "docker-cmd-drain");
        thread.setDaemon(true);
        thread.start();
        return thread;
    }

    private static String text(ByteArrayOutputStream bytes) {
        return bytes.toString(StandardCharsets.UTF_8).trim();
    }
}
