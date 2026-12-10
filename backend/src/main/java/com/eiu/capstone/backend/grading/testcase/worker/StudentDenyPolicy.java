package com.eiu.capstone.backend.grading.testcase.worker;

import java.io.FilePermission;
import java.net.NetPermission;
import java.net.SocketPermission;
import java.nio.file.Path;
import java.security.Permission;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Java-level deny for student operational-test code on the Render worker.
 * The harness is allowed through. Student frames cannot use the network,
 * start a process, or touch the filesystem except to read their own {@code .class}
 * files, OS entropy devices ({@code UUID.randomUUID()} / {@code SecureRandom}),
 * and the JDK timezone database ({@code LocalDate.now()} / {@code ZoneId}).
 */
public final class StudentDenyPolicy {

    public static final String BLOCKED_MESSAGE = "This call was blocked.";
    public static final String SYSPROP = "app.grading.student-deny";

    /** Linux NativePRNG paths; read-only so {@code UUID.randomUUID()} can run under deny. */
    private static final Set<String> ENTROPY_DEVICE_NAMES = Set.of("random", "urandom");

    private static final String TZDB_FILE_NAME = "tzdb.dat";

    private static final List<Path> CLASS_ROOTS = new ArrayList<>();

    private StudentDenyPolicy() {}

    public static void allowClassRoot(Path classesDir) {
        if (classesDir == null) {
            return;
        }
        Path root = classesDir.toAbsolutePath().normalize();
        synchronized (CLASS_ROOTS) {
            if (!CLASS_ROOTS.contains(root)) {
                CLASS_ROOTS.add(root);
            }
        }
    }

    public static void install() {
        if (System.getSecurityManager() instanceof DenyManager) {
            return;
        }
        System.setSecurityManager(new DenyManager());
    }

    public static boolean isDenied(Permission permission, Class<?>[] stack) {
        if (permission == null || !sensitive(permission)) {
            return false;
        }
        if (!studentOnStack(stack)) {
            return false;
        }
        return !allowedClassFileRead(permission)
                && !allowedEntropyDeviceRead(permission)
                && !allowedJdkTimezoneRead(permission);
    }

    private static boolean sensitive(Permission permission) {
        if (permission instanceof SocketPermission || permission instanceof NetPermission) {
            return true;
        }
        if (permission instanceof FilePermission) {
            return true;
        }
        if (permission instanceof RuntimePermission) {
            String name = permission.getName() == null ? "" : permission.getName();
            return "setSecurityManager".equals(name)
                    || name.startsWith("createClassLoader")
                    || name.startsWith("loadLibrary")
                    || name.startsWith("exitVM");
        }
        return false;
    }

    private static boolean studentOnStack(Class<?>[] stack) {
        if (stack == null) {
            return false;
        }
        ClassLoader system = ClassLoader.getSystemClassLoader();
        ClassLoader platform = ClassLoader.getPlatformClassLoader();
        for (Class<?> type : stack) {
            if (type == null) {
                continue;
            }
            ClassLoader loader = type.getClassLoader();
            if (loader != null && loader != system && loader != platform) {
                return true;
            }
        }
        return false;
    }

    /** Class files, and extension-less directories the loader stats while defining them. */
    private static boolean readableUnderRoot(String fileName) {
        String lower = fileName.toLowerCase(Locale.ROOT);
        return lower.endsWith(".class") || !fileName.contains(".");
    }

    private static boolean allowedClassFileRead(Permission permission) {
        Path path = absoluteReadPath(permission);
        if (path == null) {
            return false;
        }
        if (path.getFileName() == null || !readableUnderRoot(path.getFileName().toString())) {
            return false;
        }
        synchronized (CLASS_ROOTS) {
            for (Path root : CLASS_ROOTS) {
                if (path.startsWith(root)) {
                    return true;
                }
            }
        }
        return false;
    }

    /** Allow {@code /dev/random} and {@code /dev/urandom} reads only (not other {@code /dev} nodes). */
    private static boolean allowedEntropyDeviceRead(Permission permission) {
        Path path = absoluteReadPath(permission);
        if (path == null || path.getNameCount() < 2) {
            return false;
        }
        String device = path.getFileName().toString();
        if (!ENTROPY_DEVICE_NAMES.contains(device)) {
            return false;
        }
        return "dev".equals(path.getName(path.getNameCount() - 2).toString());
    }

    /**
     * Allow read of {@code $JAVA_HOME/lib/tzdb.dat} so a cold worker can serve
     * {@code LocalDate.now()} under deny without warming the zone rules first.
     */
    private static boolean allowedJdkTimezoneRead(Permission permission) {
        Path path = absoluteReadPath(permission);
        if (path == null || path.getFileName() == null) {
            return false;
        }
        if (!TZDB_FILE_NAME.equals(path.getFileName().toString())) {
            return false;
        }
        String javaHome = System.getProperty("java.home");
        if (javaHome == null || javaHome.isBlank()) {
            return false;
        }
        try {
            Path home = Path.of(javaHome).toAbsolutePath().normalize();
            return path.startsWith(home);
        } catch (Exception e) {
            return false;
        }
    }

    private static Path absoluteReadPath(Permission permission) {
        if (!(permission instanceof FilePermission filePermission)) {
            return null;
        }
        String actions = filePermission.getActions() == null ? "" : filePermission.getActions();
        if (!"read".equals(actions)) {
            return null;
        }
        String name = filePermission.getName();
        if (name == null || name.isBlank() || name.contains("*")) {
            return null;
        }
        try {
            return Path.of(name).toAbsolutePath().normalize();
        } catch (Exception e) {
            return null;
        }
    }

    private static final class DenyManager extends SecurityManager {
        @Override
        public void checkPermission(Permission perm) {
            if (isDenied(perm, getClassContext())) {
                throw new SecurityException(BLOCKED_MESSAGE);
            }
        }

        @Override
        public void checkPermission(Permission perm, Object context) {
            checkPermission(perm);
        }
    }
}
