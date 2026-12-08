package com.eiu.capstone.backend.grading.testcase;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicInteger;

import com.eiu.capstone.backend.grading.testcase.transport.ProcessWorkerTransport;
import com.eiu.capstone.backend.grading.testcase.worker.StudentDenyPolicy;
import com.eiu.capstone.backend.grading.testcase.worker.WorkerIpc;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class WorkerProcessClient {

    public static final int STDERR_CAP_BYTES = WorkerIpc.DEFAULT_STDOUT_CAP;
    public static final int IPC_LINE_CAP_BYTES = WorkerIpc.MAX_LINE_BYTES;
    public static final String HEAP_FLAG = "-Xmx64m";
    public static final String METASPACE_FLAG = "-XX:MaxMetaspaceSize=48m";
    public static final String EXIT_ON_OOM_FLAG = "-XX:+ExitOnOutOfMemoryError";
    public static final String SECURITY_MANAGER_ALLOW = "-Djava.security.manager=allow";
    public static final String STUDENT_DENY_FLAG = "-D" + StudentDenyPolicy.SYSPROP + "=true";

    /** Docker image layout (see backend/Dockerfile). Tried when configured path is missing. */
    public static final String DOCKER_WORKER_JAR = "/app/worker.jar";
    /** Local Maven package output relative to backend/. Tried after the Docker path. */
    public static final String LOCAL_WORKER_JAR = "target/backend-1.0.0-worker.jar";

    private final String javaBinary;
    private final Path workerJar;
    private final String heapFlag;
    private final String metaspaceFlag;
    private final boolean studentDenyEnabled;

    @Autowired
    public WorkerProcessClient(
            @Value("${app.grading.worker-java:java}") String javaBinary,
            @Value("${app.grading.worker-jar:/app/worker.jar}") String workerJar,
            @Value("${app.grading.worker-xmx:64m}") String workerXmx,
            @Value("${app.grading.worker-max-metaspace:48m}") String workerMaxMetaspace,
            @Value("${app.grading.student-deny.enabled:false}") boolean studentDenyEnabled) {
        this(resolveJavaBinary(javaBinary),
                resolveWorkerJar(workerJar),
                toXmxFlag(workerXmx),
                toMetaspaceFlag(workerMaxMetaspace),
                studentDenyEnabled);
    }

    /** Explicit resolved path (tests); skips configured/fallback resolution. */
    public WorkerProcessClient(String javaBinary, Path workerJar) {
        this(javaBinary, workerJar, HEAP_FLAG, METASPACE_FLAG, false);
    }

    public WorkerProcessClient(String javaBinary,
                               Path workerJar,
                               String heapFlag,
                               String metaspaceFlag) {
        this(javaBinary, workerJar, heapFlag, metaspaceFlag, false);
    }

    public WorkerProcessClient(String javaBinary,
                               Path workerJar,
                               String heapFlag,
                               String metaspaceFlag,
                               boolean studentDenyEnabled) {
        this.javaBinary = javaBinary;
        this.workerJar = workerJar;
        this.heapFlag = heapFlag == null || heapFlag.isBlank() ? HEAP_FLAG : heapFlag;
        this.metaspaceFlag = metaspaceFlag == null || metaspaceFlag.isBlank() ? METASPACE_FLAG : metaspaceFlag;
        this.studentDenyEnabled = studentDenyEnabled;
    }

    public boolean isStudentDenyEnabled() {
        return studentDenyEnabled;
    }

    private static String toXmxFlag(String xmx) {
        if (xmx == null || xmx.isBlank()) {
            return HEAP_FLAG;
        }
        String trimmed = xmx.trim();
        return trimmed.startsWith("-Xmx") ? trimmed : "-Xmx" + trimmed;
    }

    private static String toMetaspaceFlag(String maxMetaspace) {
        if (maxMetaspace == null || maxMetaspace.isBlank()) {
            return METASPACE_FLAG;
        }
        String trimmed = maxMetaspace.trim();
        return trimmed.startsWith("-XX:") ? trimmed : "-XX:MaxMetaspaceSize=" + trimmed;
    }

    /**
     * Prefer the configured path when it exists. Otherwise fall back to the Docker image
     * layout, then the local Maven artifact — so local {@code mvn spring-boot:run} finds
     * {@code target/backend-1.0.0-worker.jar} when {@code /app/worker.jar} is absent.
     */
    static Path resolveWorkerJar(String configured) {
        return resolveWorkerJar(configured, List.of(DOCKER_WORKER_JAR, LOCAL_WORKER_JAR));
    }

    /** Tests inject fallback candidates via this overload. */
    public static Path resolveWorkerJar(String configured, List<String> fallbacks) {
        Path configuredPath = Path.of(configured == null || configured.isBlank()
                ? DOCKER_WORKER_JAR
                : configured.trim());
        if (Files.isRegularFile(configuredPath)) {
            return configuredPath.toAbsolutePath().normalize();
        }
        if (fallbacks != null) {
            for (String candidate : fallbacks) {
                Path path = Path.of(candidate);
                if (Files.isRegularFile(path)) {
                    return path.toAbsolutePath().normalize();
                }
            }
        }
        return configuredPath;
    }

    /**
     * Use configured Java when present (e.g. bundled {@code runtime/jdk/bin/java.exe}); otherwise {@code java} on PATH.
     * Desktop practice folders often omit a bundled JDK; the launcher .bat already falls back the same way.
     */
    public static String resolveJavaBinary(String configured) {
        if (configured == null || configured.isBlank()) {
            return "java";
        }
        String trimmed = configured.trim();
        if ("java".equalsIgnoreCase(trimmed)) {
            return "java";
        }
        Path path = Path.of(trimmed);
        if (Files.isRegularFile(path)) {
            return path.toAbsolutePath().normalize().toString();
        }
        String fileName = path.getFileName().toString();
        if (!fileName.toLowerCase(Locale.ROOT).endsWith(".exe")) {
            Path withExe = path.resolveSibling(fileName + ".exe");
            if (Files.isRegularFile(withExe)) {
                return withExe.toAbsolutePath().normalize().toString();
            }
        }
        return "java";
    }

    public List<String> productionCommand(String... workerArgs) {
        if (!Files.isRegularFile(workerJar)) {
            throw new WorkerSpawnException("Missing worker jar: " + workerJar.toAbsolutePath());
        }
        List<String> command = new ArrayList<>();
        command.add(javaBinary);
        command.add(heapFlag);
        command.add(metaspaceFlag);
        command.add(EXIT_ON_OOM_FLAG);
        command.add("-jar");
        command.add(workerJar.toAbsolutePath().toString());
        if (workerArgs != null) {
            command.addAll(List.of(workerArgs));
        }
        return command;
    }

    /**
     * Operational-test session command. Adds the student deny flags only when that mode is on.
     * Class-tab {@code --reflect} keeps {@link #productionCommand(String...)}.
     */
    public List<String> operationalCommand(String... workerArgs) {
        List<String> command = productionCommand(workerArgs);
        if (!studentDenyEnabled) {
            return command;
        }
        command.add(1, SECURITY_MANAGER_ALLOW);
        command.add(2, STUDENT_DENY_FLAG);
        return command;
    }

    public WorkerSession start(String... workerArgs) {
        return startCommand(operationalCommand(workerArgs));
    }

    public WorkerSession startCommand(List<String> command) {
        if (command == null || command.isEmpty()) {
            throw new WorkerSpawnException("Worker command is empty");
        }
        ProcessBuilder builder = new ProcessBuilder(command);
        WorkerEnvironment.apply(builder);
        builder.redirectErrorStream(false);
        Process process;
        try {
            process = builder.start();
        } catch (Exception e) {
            throw new WorkerSpawnException("Failed to start worker process", e);
        }
        AtomicInteger stderrKept = new AtomicInteger();
        Thread drain = new Thread(() -> drainStderr(process, stderrKept), "worker-stderr-drain");
        drain.setDaemon(true);
        drain.start();
        return new WorkerSession(new ProcessWorkerTransport(process, drain, stderrKept));
    }

    public WorkerSession killAndRespawnCommand(WorkerSession session, List<String> command) {
        if (session != null) {
            session.close();
        }
        WorkerSession next = startCommand(command);
        next.incrementRespawnCount();
        if (session != null) {
            for (int i = 0; i < session.respawnCount(); i++) {
                next.incrementRespawnCount();
            }
        }
        return next;
    }

    public boolean waitThenKillOnTimeout(WorkerSession session, Duration timeout) {
        if (session == null) {
            return false;
        }
        try {
            boolean exited = session.process().waitFor(timeout.toMillis(), java.util.concurrent.TimeUnit.MILLISECONDS);
            if (exited) {
                return false;
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        ProcessTreeKiller.kill(session.process());
        return true;
    }

    private static void drainStderr(Process process, AtomicInteger stderrKept) {
        byte[] buffer = new byte[4096];
        try (InputStream err = process.getErrorStream()) {
            int read;
            while ((read = err.read(buffer)) != -1) {
                int already = stderrKept.get();
                int room = Math.max(0, STDERR_CAP_BYTES - already);
                if (room > 0) {
                    stderrKept.addAndGet(Math.min(room, read));
                }
            }
        } catch (Exception ignored) {
            // process closed
        }
    }
}
