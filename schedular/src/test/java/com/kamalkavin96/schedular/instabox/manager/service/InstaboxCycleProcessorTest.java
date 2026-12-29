package com.kamalkavin96.schedular.instabox.manager.service;

import com.kamalkavin96.schedular.instabox.client.InstaboxLifecycleApiClient;
import com.kamalkavin96.schedular.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto.Machine;
import com.kamalkavin96.schedular.instabox.entity.InstaboxOrganizationEntity;
import com.kamalkavin96.schedular.instabox.manager.entity.InstaboxVmCycleEntity;
import com.kamalkavin96.schedular.jobs.coordination.ProviderResourceLock;
import com.kamalkavin96.schedular.jobs.service.ProviderJobProcessor;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.function.Supplier;
import static com.kamalkavin96.schedular.instabox.manager.service.CyclePolicy.Phase.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class InstaboxCycleProcessorTest {
    private static final String ID = "m_" + "a".repeat(26);
    private final InstaboxVmCycleStore store = mock(InstaboxVmCycleStore.class);
    private final WorkerMachineInventory machines = mock(WorkerMachineInventory.class);
    private final ProviderResourceLock lifecycle = mock(ProviderResourceLock.class);
    private final InstaboxLifecycleApiClient client = mock(InstaboxLifecycleApiClient.class);
    private final InstaboxCycleProcessor processor = new InstaboxCycleProcessor(store, machines, lifecycle, client);
    private final InstaboxVmCycleEntity row = new InstaboxVmCycleEntity();
    private final ProviderJobProcessor.Context context = new ProviderJobProcessor.Context(
            InstaboxCycleProcessor.ID, 0, new CyclePolicy.Config(470,300).map(), () -> true);

    @BeforeEach void setup() {
        row.setMachineId(ID);
        row.setEnabled(true);
        row.setPhase(IDLE);
        row.setNextCheckAt(Instant.now().minusSeconds(1));
        when(store.due(any())).thenReturn(List.of(ID));
        when(store.get(ID)).thenReturn(row);
        when(store.save(any())).thenAnswer(i -> i.getArgument(0));
        when(store.canSubmit(eq(ID), anyString())).thenReturn(true);
        when(lifecycle.withLock(eq("instabox"), eq(ID), any())).thenAnswer(i -> {
            Supplier<?> action = i.getArgument(2);
            return action.get();
        });
    }

    private Machine remote(String state) {
        var provider = mock(Machine.class);
        when(provider.state()).thenReturn(state);
        when(provider.desiredState()).thenReturn(state);
        when(provider.runStartedAt()).thenReturn(OffsetDateTime.now(ZoneOffset.UTC).minusMinutes(480));
        when(provider.vault()).thenReturn(true);
        when(machines.refreshMachineDetails(ID)).thenReturn(new WorkerMachineInventory.LiveMachine("org1", provider));
        var organization = new InstaboxOrganizationEntity();
        organization.setApiKey("test-only-key");
        when(machines.findOrginizationById("org1")).thenReturn(organization);
        return provider;
    }

    @Test void intentIsPersistedBeforeSendingExactlyOneSuspendRequest() {
        remote("running");
        processor.run(context);
        assertEquals(SUSPEND_INTENT, row.getPhase());
        assertNotNull(row.getPendingToken());
        var order = inOrder(store, client);
        order.verify(store).save(row);
        order.verify(client).suspendMachine(ID, "test-only-key", row.getPendingToken());
        order.verify(store).accepted(eq(ID), eq(row.getPendingToken()), isNull(), any(), eq(15));
        verifyNoMoreInteractions(client);
    }

    @Test void recoveredUnacknowledgedIntentDoesNotRepeatMutation() {
        row.setPhase(SUSPEND_INTENT);
        row.setPendingToken("prior");
        processor.run(context);
        assertEquals(REVIEW, row.getPhase());
        verify(store).save(row);
        verifyNoInteractions(client, machines);
    }

    @Test void externalSuspensionIsNeverAutomaticallyResumed() {
        remote("suspended");
        processor.run(context);
        assertEquals(IDLE, row.getPhase());
        verifyNoInteractions(client);
    }

    @Test void cooldownDefersManagedResumeAndPreservesVaultWhenDue() {
        row.setPhase(WAIT_RESUME);
        row.setLastSuspendedAt(Instant.now().minusSeconds(600));
        var provider = remote("suspended");
        when(provider.cooldownUntil()).thenReturn(OffsetDateTime.now(ZoneOffset.UTC).plusMinutes(2));
        processor.run(context);
        assertEquals(WAIT_RESUME, row.getPhase());
        assertTrue(row.getNextResumeAt().isAfter(Instant.now()));
        verifyNoInteractions(client);
        row.setNextCheckAt(Instant.now().minusSeconds(1));
        when(provider.cooldownUntil()).thenReturn(OffsetDateTime.now(ZoneOffset.UTC).minusMinutes(1));
        processor.run(context);
        assertEquals(RESUME_INTENT, row.getPhase());
        verify(client).resumeMachine(ID, "test-only-key", row.getPendingToken(), true);
    }

    @Test void disablingJobPreventsProviderReadAndMutation() {
        processor.run(new ProviderJobProcessor.Context(InstaboxCycleProcessor.ID, 0,
                new CyclePolicy.Config(470,300).map(), () -> false));
        verifyNoInteractions(machines, client);
    }

    @Test void shortDelayChecksSuspensionAfterOneSecond() {
        remote("running");
        processor.run(new ProviderJobProcessor.Context(InstaboxCycleProcessor.ID, 0,
                new CyclePolicy.Config(470,1).map(), () -> true));
        verify(store).accepted(eq(ID), eq(row.getPendingToken()), isNull(), any(), eq(1));
        assertEquals(SUSPEND_INTENT, row.getPhase());
    }
    @Test void coordinationConflictDoesNotReadOrMutateProvider() {
        when(lifecycle.withLock(eq("instabox"), eq(ID), any())).thenThrow(new ProviderResourceLock.Unavailable(
                org.springframework.http.HttpStatus.CONFLICT,"Busy"));
        processor.run(context);
        verifyNoInteractions(machines, client);
        verify(store,never()).save(any());
    }
    @Test void registeredDefinitionAcceptsSecondsAndReportsName() {
        var valid = new CyclePolicy.Config(470,1,"Daily cycle").map();
        assertEquals(valid, processor.validateConfig(valid));
        assertTrue(processor.definition().configurable());
        assertTrue(processor.definition().fields().stream().anyMatch(field -> field.key().equals("resumeDelaySeconds")));
        assertThrows(IllegalArgumentException.class, () -> processor.validateConfig(java.util.Map.of("resumeDelayMinutes",5)));
    }
}
