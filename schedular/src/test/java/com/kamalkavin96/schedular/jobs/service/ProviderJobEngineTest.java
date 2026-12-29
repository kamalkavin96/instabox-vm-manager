package com.kamalkavin96.schedular.jobs.service;

import org.junit.jupiter.api.Test;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ProviderJobEngineTest {
    @Test void twoJobsUseOneVirtualThreadAndDisableReleasesIt() throws Exception {
        var store = mock(ProviderJobStore.class);
        var enabled = new AtomicBoolean(true);
        var work = new CountDownLatch(2);
        var released = new CountDownLatch(1);
        Set<Thread> threads = ConcurrentHashMap.newKeySet();
        Set<String> claimed = ConcurrentHashMap.newKeySet();

        ProviderJobProcessor first = processor("first", work, threads);
        ProviderJobProcessor second = processor("second", work, threads);
        when(store.enabledControls()).thenAnswer(i -> enabled.get() ? List.of(new ProviderJobStore.Control(first.id(),"test",0), new ProviderJobStore.Control(second.id(),"test",0)) : List.of());
        when(store.enabledJobs("test")).thenAnswer(i -> enabled.get() ? List.of(first.id(), second.id()) : List.of());
        when(store.renew(anyString(), anyLong(), anyString())).thenReturn(true);
        when(store.claim(anyString(), anyString(), anyString())).thenAnswer(i -> {
            String id = i.getArgument(0);
            var snapshot = mock(ProviderJobStore.Snapshot.class);
            when(snapshot.config()).thenReturn(Map.of());
            when(snapshot.nextRunAt()).thenReturn(Instant.now().plusSeconds(300));
            return new ProviderJobStore.Claim(snapshot, claimed.add(id));
        });
        doAnswer(i -> { released.countDown(); return null; }).when(store).release(eq("test"), anyString());
        var engine = new ProviderJobEngine(store, List.of(first, second), true);
        try {
            engine.start();
            assertTrue(work.await(5, TimeUnit.SECONDS));
            assertEquals(1, threads.size());
            assertTrue(threads.iterator().next().isVirtual());
            enabled.set(false);
            engine.reconcile();
            assertTrue(released.await(5, TimeUnit.SECONDS));
        } finally { engine.shutdown(); }
    }

    @Test void disabledExecutionDoesNotClaimOrSeedJobs() {
        var store = mock(ProviderJobStore.class);
        var engine = new ProviderJobEngine(store,List.of(),false);
        try { engine.start(); engine.reconcile(); verifyNoInteractions(store); }
        finally { engine.shutdown(); }
    }

    private ProviderJobProcessor processor(String key, CountDownLatch work, Set<Thread> threads) {
        return new ProviderJobProcessor() {
            public String provider() { return "test"; }
            public String jobKey() { return key; }
            public Map<String, Object> defaults() { return Map.of(); }
            public Result run(Context context) {
                if (context.active()) { threads.add(Thread.currentThread()); work.countDown(); }
                return new Result(Instant.now().plusSeconds(300), 1);
            }
        };
    }
}
