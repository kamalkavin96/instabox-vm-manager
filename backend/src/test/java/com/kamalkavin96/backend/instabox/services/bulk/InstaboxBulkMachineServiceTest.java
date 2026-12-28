package com.kamalkavin96.backend.instabox.services.bulk;

import com.kamalkavin96.backend.instabox.dto.client.request.StartMachineRequest;
import com.kamalkavin96.backend.instabox.dto.client.request.StopMachineRequest;
import com.kamalkavin96.backend.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto.Machine;
import com.kamalkavin96.backend.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto.Spec;
import com.kamalkavin96.backend.instabox.dto.response.machine.InstaboxMachineResponse;
import com.kamalkavin96.backend.instabox.services.InstaboxLifecycleService;
import com.kamalkavin96.backend.instabox.services.InstaboxMachineService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import java.util.function.Supplier;
import org.springframework.http.HttpStatus;

import java.util.ArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.springframework.web.server.ResponseStatusException;

import static com.kamalkavin96.backend.instabox.services.bulk.InstaboxBulkAction.*;
import static com.kamalkavin96.backend.instabox.services.bulk.InstaboxBulkMachineService.Outcome.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class InstaboxBulkMachineServiceTest {
    private static final String ID = "m_" + "a".repeat(26);
    private final InstaboxMachineService machines = mock(InstaboxMachineService.class);
    private final InstaboxLifecycleService lifecycle = mock(InstaboxLifecycleService.class);
    private final InstaboxBulkMachineService bulk = new InstaboxBulkMachineService(machines, lifecycle);
    private final InstaboxMachineResponse dto = InstaboxMachineResponse.builder().machineId(ID).state("stopped").build();

    @BeforeEach void reserveLifecycle() {
        when(lifecycle.withMachineLifecycle(anyString(),any())).thenAnswer(invocation -> {
            Supplier<?> task=invocation.getArgument(1);
            return task.get();
        });
    }

    private Machine live(String state) {
        Machine provider = mock(Machine.class);
        when(provider.state()).thenReturn(state);
        when(machines.refreshMachineDetails(ID)).thenReturn(new InstaboxMachineService.LiveMachine(dto, provider));
        return provider;
    }

    @Test void startUsesActualComputeAndVault() {
        Machine provider = live("stopped");
        when(provider.spec()).thenReturn(new Spec(2, 2048, 8, 16));
        when(provider.vault()).thenReturn(false);
        assertEquals(ACCEPTED, bulk.execute(ID, START).outcome());
        verify(lifecycle).startMachine(ID, new StartMachineRequest(false, 2, 2048, false, false));
        verify(lifecycle).withMachineLifecycle(eq(ID),any());
        verifyNoMoreInteractions(lifecycle);
    }

    @Test void missingComputeOrVaultDoesNotStartWithDefaults() {
        live("stopped");
        assertEquals(SKIPPED, bulk.execute(ID, START).outcome());
        verify(lifecycle).withMachineLifecycle(eq(ID),any());
        verifyNoMoreInteractions(lifecycle);
    }

    @Test void stopIsGraceful() {
        live("running");
        assertEquals(ACCEPTED, bulk.execute(ID, STOP).outcome());
        verify(lifecycle).stopMachine(ID, new StopMachineRequest(30, false));
    }

    @Test void suspendOnlyRunningAndResumePreservesVault() {
        live("running");
        assertEquals(ACCEPTED, bulk.execute(ID, SUSPEND).outcome());
        Machine provider = live("suspended");
        when(provider.vault()).thenReturn(true);
        assertEquals(ACCEPTED, bulk.execute(ID, RESUME).outcome());
        verify(lifecycle).suspendMachine(ID);
        verify(lifecycle).resumeMachine(ID, true);
    }

    @Test void wrongStateSkipsWithoutMutation() {
        live("running");
        assertEquals(SKIPPED, bulk.execute(ID, START).outcome());
        verify(lifecycle).withMachineLifecycle(eq(ID),any());
        verifyNoMoreInteractions(lifecycle);
    }

    @Test void syncDoesNotUseLifecycleApi() {
        when(machines.syncSelectedMachine(ID)).thenReturn(dto);
        assertEquals(SYNCED, bulk.execute(ID, SYNC).outcome());
        verify(machines).syncSelectedMachine(ID);
        verifyNoInteractions(lifecycle);
    }

    @Test void capacityAndMachineReservationAreReleasedAfterFailure() {
        when(machines.refreshMachineDetails(ID)).thenThrow(new IllegalStateException("test failure"));
        assertThrows(IllegalStateException.class, () -> bulk.refresh(ID));
        reset(machines);
        live("stopped");
        assertSame(dto, bulk.refresh(ID));
    }

    @Test void tenRequestsAreAdmittedAndTheEleventhIsRejectedUntilCapacityReturns() throws Exception {
        var entered = new CountDownLatch(10);
        var release = new CountDownLatch(1);
        when(machines.syncSelectedMachine(anyString())).thenAnswer(invocation -> {
            entered.countDown();
            if (!release.await(10, TimeUnit.SECONDS))
                throw new IllegalStateException("Timed out waiting for the test barrier");
            return dto;
        });

        var executor = Executors.newFixedThreadPool(10);
        var requests = new ArrayList<Future<InstaboxBulkMachineService.Result>>();
        String extraId = "m_" + "z".repeat(26);
        try {
            for (int index = 0; index < 10; index++) {
                String machineId = "m_" + String.valueOf((char) ('a' + index)).repeat(26);
                requests.add(executor.submit(() -> bulk.execute(machineId, SYNC)));
            }
            assertTrue(entered.await(10, TimeUnit.SECONDS), "All ten request slots must be admitted");
            var error = assertThrows(ResponseStatusException.class, () -> bulk.execute(extraId, SYNC));
            assertEquals(HttpStatus.TOO_MANY_REQUESTS, error.getStatusCode());
            verify(machines, never()).syncSelectedMachine(extraId);

            release.countDown();
            for (var request : requests)
                assertEquals(SYNCED, request.get(10, TimeUnit.SECONDS).outcome());

            assertEquals(SYNCED, bulk.execute(extraId, SYNC).outcome());
            verify(machines, times(11)).syncSelectedMachine(anyString());
        } finally {
            release.countDown();
            executor.shutdownNow();
        }
    }

    @Test void invalidIdentityNeverCallsProvider() {
        assertThrows(ResponseStatusException.class, () -> bulk.execute("../bad-id", SYNC));
        verifyNoInteractions(machines, lifecycle);
    }
}
