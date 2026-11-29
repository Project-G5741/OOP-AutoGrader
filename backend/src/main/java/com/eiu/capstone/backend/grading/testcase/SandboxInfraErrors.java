package com.eiu.capstone.backend.grading.testcase;

public final class SandboxInfraErrors {

    public static final String STUDENT_MESSAGE = "Sandbox runner unavailable";

    /** Distinct from unavailable: VM/runner is booting after wake. */
    public static final String WAKING_MESSAGE =
            "Sandbox is starting. Try again in a few minutes.";

    private SandboxInfraErrors() {
    }
}
