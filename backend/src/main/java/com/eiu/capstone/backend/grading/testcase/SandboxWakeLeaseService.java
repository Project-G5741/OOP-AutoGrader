package com.eiu.capstone.backend.grading.testcase;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicReference;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Login / OT keep-awake window for the Azure VM that hosts sandbox-runner.
 * When wake is disabled, {@link #ensureAwakeForOt()} is a no-op READY.
 */
@Component
@Profile("!desktop & !desktop-lecturer")
public class SandboxWakeLeaseService {

    public enum WakeState {
        SLEEPING,
        WAKING,
        READY,
        ERROR
    }

    private static final Logger log = LoggerFactory.getLogger(SandboxWakeLeaseService.class);

    private final boolean wakeEnabled;
    private final boolean sandboxEnabled;
    private final long idleMs;
    private final String subscriptionId;
    private final String resourceGroup;
    private final String vmName;
    private final String runnerUrl;
    private final AzureVmPower azureVmPower;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    private final Object lock = new Object();
    private final AtomicReference<WakeState> state = new AtomicReference<>(WakeState.SLEEPING);
    private long leaseDeadlineMs;

    @Autowired
    public SandboxWakeLeaseService(
            @Value("${app.grading.sandbox.wake.enabled:false}") boolean wakeEnabled,
            @Value("${app.grading.sandbox.enabled:false}") boolean sandboxEnabled,
            @Value("${app.grading.sandbox.wake.idle-minutes:15}") int idleMinutes,
            @Value("${app.grading.sandbox.wake.azure-subscription-id:}") String subscriptionId,
            @Value("${app.grading.sandbox.wake.azure-resource-group:}") String resourceGroup,
            @Value("${app.grading.sandbox.wake.azure-vm-name:}") String vmName,
            @Value("${app.grading.sandbox.runner-url:}") String runnerUrl) {
        this(wakeEnabled, sandboxEnabled, idleMinutes, subscriptionId, resourceGroup, vmName, runnerUrl,
                new AzCliVmPower());
    }

    SandboxWakeLeaseService(
            boolean wakeEnabled,
            boolean sandboxEnabled,
            int idleMinutes,
            String subscriptionId,
            String resourceGroup,
            String vmName,
            String runnerUrl,
            AzureVmPower azureVmPower) {
        this.wakeEnabled = wakeEnabled;
        this.sandboxEnabled = sandboxEnabled;
        this.idleMs = Math.max(1, idleMinutes) * 60_000L;
        this.subscriptionId = blankToEmpty(subscriptionId);
        this.resourceGroup = blankToEmpty(resourceGroup);
        this.vmName = blankToEmpty(vmName);
        this.runnerUrl = blankToEmpty(runnerUrl);
        this.azureVmPower = azureVmPower == null ? new AzCliVmPower() : azureVmPower;
    }

    public boolean isEnabled() {
        return wakeEnabled && sandboxEnabled;
    }

    /** Fire-and-forget wake on successful login. */
    public void ensureAwakeAsync() {
        if (!isEnabled()) {
            return;
        }
        CompletableFuture.runAsync(() -> {
            try {
                ensureAwakeForOt();
            } catch (Exception e) {
                log.warn("Sandbox VM wake on login failed", e);
            }
        });
    }

    /**
     * Ensure the VM/runner is up for OT. Extends the idle lease when READY.
     */
    public WakeState ensureAwakeForOt() {
        if (!isEnabled()) {
            return WakeState.READY;
        }
        synchronized (lock) {
            WakeState current = state.get();
            if (current == WakeState.READY && runnerHealthy()) {
                touchLocked();
                return WakeState.READY;
            }
            if (current == WakeState.WAKING) {
                if (runnerHealthy()) {
                    state.set(WakeState.READY);
                    touchLocked();
                    return WakeState.READY;
                }
                return WakeState.WAKING;
            }
            state.set(WakeState.WAKING);
            touchLocked();
        }
        try {
            if (!azureConfigured()) {
                log.warn("Sandbox wake enabled but Azure VM identity is incomplete");
                state.set(WakeState.ERROR);
                return WakeState.ERROR;
            }
            azureVmPower.start(subscriptionId, resourceGroup, vmName);
            if (waitForRunnerHealthy(Duration.ofMinutes(8))) {
                synchronized (lock) {
                    state.set(WakeState.READY);
                    touchLocked();
                }
                return WakeState.READY;
            }
            state.set(WakeState.WAKING);
            return WakeState.WAKING;
        } catch (Exception e) {
            log.warn("Sandbox VM start failed", e);
            state.set(WakeState.ERROR);
            return WakeState.ERROR;
        }
    }

    public void touchOt() {
        if (!isEnabled()) {
            return;
        }
        synchronized (lock) {
            if (state.get() == WakeState.READY) {
                touchLocked();
            }
        }
    }

    public WakeState currentState() {
        return state.get();
    }

    @Scheduled(fixedDelayString = "${app.grading.sandbox.wake.sweep-ms:60000}")
    public void sweepIdle() {
        if (!isEnabled()) {
            return;
        }
        synchronized (lock) {
            if (state.get() != WakeState.READY && state.get() != WakeState.WAKING) {
                return;
            }
            if (System.currentTimeMillis() < leaseDeadlineMs) {
                return;
            }
        }
        try {
            if (azureConfigured()) {
                azureVmPower.deallocate(subscriptionId, resourceGroup, vmName);
            }
        } catch (Exception e) {
            log.warn("Sandbox VM deallocate failed", e);
        } finally {
            state.set(WakeState.SLEEPING);
        }
    }

    private void touchLocked() {
        leaseDeadlineMs = System.currentTimeMillis() + idleMs;
    }

    private boolean azureConfigured() {
        return !subscriptionId.isBlank() && !resourceGroup.isBlank() && !vmName.isBlank();
    }

    private boolean waitForRunnerHealthy(Duration budget) {
        long deadline = System.currentTimeMillis() + budget.toMillis();
        while (System.currentTimeMillis() < deadline) {
            if (runnerHealthy()) {
                return true;
            }
            try {
                Thread.sleep(5_000L);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return false;
            }
        }
        return runnerHealthy();
    }

    private boolean runnerHealthy() {
        if (runnerUrl.isBlank()) {
            return false;
        }
        try {
            String base = runnerUrl.endsWith("/") ? runnerUrl.substring(0, runnerUrl.length() - 1) : runnerUrl;
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(base + "/health"))
                    .timeout(Duration.ofSeconds(5))
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            return response.statusCode() >= 200 && response.statusCode() < 300;
        } catch (Exception e) {
            return false;
        }
    }

    private static String blankToEmpty(String value) {
        return value == null ? "" : value.trim();
    }

    interface AzureVmPower {
        void start(String subscriptionId, String resourceGroup, String vmName) throws Exception;

        void deallocate(String subscriptionId, String resourceGroup, String vmName) throws Exception;
    }

    static final class AzCliVmPower implements AzureVmPower {
        @Override
        public void start(String subscriptionId, String resourceGroup, String vmName) throws Exception {
            runAz(List.of(
                    "vm", "start",
                    "--subscription", subscriptionId,
                    "--resource-group", resourceGroup,
                    "--name", vmName));
        }

        @Override
        public void deallocate(String subscriptionId, String resourceGroup, String vmName) throws Exception {
            runAz(List.of(
                    "vm", "deallocate",
                    "--subscription", subscriptionId,
                    "--resource-group", resourceGroup,
                    "--name", vmName));
        }

        private static void runAz(List<String> args) throws Exception {
            List<String> command = new ArrayList<>();
            command.add("az");
            command.addAll(args);
            ProcessBuilder builder = new ProcessBuilder(command);
            builder.redirectErrorStream(true);
            Process process = builder.start();
            String output = new String(process.getInputStream().readAllBytes());
            int code = process.waitFor();
            if (code != 0) {
                throw new IllegalStateException("az failed (" + code + "): " + output);
            }
        }
    }
}
