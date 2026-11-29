package com.eiu.capstone.backend.grading.testcase;

import java.nio.file.Path;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class WorkerSessionFactory {

    private final boolean sandboxEnabled;
    private final WorkerProcessClient workerProcessClient;
    private final RemoteWorkerSessionClient remoteWorkerSessionClient;
    private final SandboxWakeLeaseService wakeLease;

    @Autowired
    public WorkerSessionFactory(
            @Value("${app.grading.sandbox.enabled:false}") boolean sandboxEnabled,
            WorkerProcessClient workerProcessClient,
            RemoteWorkerSessionClient remoteWorkerSessionClient,
            @Autowired(required = false) SandboxWakeLeaseService wakeLease) {
        this.sandboxEnabled = sandboxEnabled;
        this.workerProcessClient = workerProcessClient;
        this.remoteWorkerSessionClient = remoteWorkerSessionClient;
        this.wakeLease = wakeLease;
    }

    /** Test helper: local-only factory (sandbox off). */
    public WorkerSessionFactory(WorkerProcessClient workerProcessClient) {
        this(false, workerProcessClient, null, null);
    }

    /** Test helper with explicit sandbox flag and remotes. */
    public WorkerSessionFactory(
            boolean sandboxEnabled,
            WorkerProcessClient workerProcessClient,
            RemoteWorkerSessionClient remoteWorkerSessionClient) {
        this(sandboxEnabled, workerProcessClient, remoteWorkerSessionClient, null);
    }

    public WorkerSessionHandle open(Path submissionOrCompileRoot, int timeoutSeconds) {
        if (sandboxEnabled) {
            if (wakeLease != null && wakeLease.isEnabled()) {
                SandboxWakeLeaseService.WakeState wake = wakeLease.ensureAwakeForOt();
                if (wake == SandboxWakeLeaseService.WakeState.WAKING) {
                    return WorkerSessionHandle.failedRemote(SandboxInfraErrors.WAKING_MESSAGE, 0);
                }
                if (wake != SandboxWakeLeaseService.WakeState.READY) {
                    return WorkerSessionHandle.failedRemote(SandboxInfraErrors.STUDENT_MESSAGE, 0);
                }
            }
            if (submissionOrCompileRoot == null || remoteWorkerSessionClient == null) {
                return WorkerSessionHandle.failedRemote(SandboxInfraErrors.STUDENT_MESSAGE, 0);
            }
            WorkerSessionHandle handle = remoteWorkerSessionClient.open(submissionOrCompileRoot, timeoutSeconds);
            if (wakeLease != null && wakeLease.isEnabled() && handle.isAlive()) {
                wakeLease.touchOt();
            }
            return handle;
        }
        return WorkerSessionHandle.start(workerProcessClient, timeoutSeconds);
    }

    public boolean isSandboxEnabled() {
        return sandboxEnabled;
    }
}
