package com.eiu.capstone.backend.grading.testcase;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.Test;

import com.eiu.capstone.backend.grading.testcase.SandboxWakeLeaseService.AzureVmPower;
import com.eiu.capstone.backend.grading.testcase.SandboxWakeLeaseService.WakeState;

class SandboxWakeLeaseServiceTest {

    @Test
    void disabledWakeAlwaysReady() {
        SandboxWakeLeaseService service = new SandboxWakeLeaseService(
                false, true, 15, "sub", "rg", "vm", "http://127.0.0.1:9", new CountingPower());
        assertFalse(service.isEnabled());
        assertEquals(WakeState.READY, service.ensureAwakeForOt());
    }

    @Test
    void incompleteAzureIdentityReturnsError() {
        CountingPower power = new CountingPower();
        SandboxWakeLeaseService service = new SandboxWakeLeaseService(
                true, true, 15, "", "rg", "vm", "http://127.0.0.1:9", power);
        assertTrue(service.isEnabled());
        assertEquals(WakeState.ERROR, service.ensureAwakeForOt());
        assertEquals(0, power.starts.get());
    }

    @Test
    void startFailureReturnsError() {
        AzureVmPower power = new AzureVmPower() {
            @Override
            public void start(String subscriptionId, String resourceGroup, String vmName) {
                throw new IllegalStateException("boom");
            }

            @Override
            public void deallocate(String subscriptionId, String resourceGroup, String vmName) {
            }
        };
        SandboxWakeLeaseService service = new SandboxWakeLeaseService(
                true, true, 15, "sub", "rg", "vm", "http://127.0.0.1:9", power);
        assertEquals(WakeState.ERROR, service.ensureAwakeForOt());
    }

    private static final class CountingPower implements AzureVmPower {
        private final AtomicInteger starts = new AtomicInteger();

        @Override
        public void start(String subscriptionId, String resourceGroup, String vmName) {
            starts.incrementAndGet();
        }

        @Override
        public void deallocate(String subscriptionId, String resourceGroup, String vmName) {
        }
    }
}
