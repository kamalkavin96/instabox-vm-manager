package com.kamalkavin96.backend.jobs.service;

import com.kamalkavin96.backend.jobs.entity.ProviderJobEntity;
import com.kamalkavin96.backend.jobs.repository.ProviderJobRepository;
import org.junit.jupiter.api.Test;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ProviderJobStoreTest {
    @Test void leasesFenceOtherReplicasAndChangedConfiguration() {
        var repo = mock(ProviderJobRepository.class);
        var store = new ProviderJobStore(repo);
        var job = new ProviderJobEntity();
        job.setId("instabox:auto-cycle");
        job.setProvider("instabox"); job.setJobKey("auto-cycle");
        job.setConfig(Map.of("runMinutes", 470)); job.setEnabled(true);
        job.setStatus("WAITING"); job.setNextRunAt(Instant.now().minusSeconds(1));
        job.setUpdatedAt(Instant.now());
        when(repo.lock(job.getId())).thenReturn(Optional.of(job));
        var claimed = store.claim(job.getId(), "owner-a", "worker-a");
        assertTrue(claimed.due());
        assertNull(store.claim(job.getId(), "owner-b", "worker-b"));
        assertTrue(store.renew(job.getId(), 0, "owner-a"));
        job.setLeaseUntil(Instant.now().minusSeconds(1));
        assertNotNull(store.claim(job.getId(), "owner-b", "worker-b"));
        assertFalse(store.renew(job.getId(), 0, "owner-a"));
        store.configure(job.getId(), 0, false, Map.of("runMinutes", 470));
        assertFalse(store.renew(job.getId(), 0, "owner-b"));
        assertNull(store.claim(job.getId(), "owner-c", "worker-c"));
        assertEquals(1, job.getConfigRevision());
    }
}
