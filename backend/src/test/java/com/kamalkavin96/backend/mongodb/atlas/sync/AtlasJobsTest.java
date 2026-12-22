package com.kamalkavin96.backend.mongodb.atlas.sync;

import com.kamalkavin96.backend.mongodb.atlas.account.repository.AtlasAccountRepository;
import com.kamalkavin96.backend.mongodb.atlas.account.service.AtlasAccountSyncService;
import com.kamalkavin96.backend.mongodb.atlas.common.enums.AtlasSyncStatus;
import com.kamalkavin96.backend.mongodb.atlas.connection.client.AtlasMongoClientFactory;
import com.kamalkavin96.backend.mongodb.atlas.connection.repository.AtlasClusterConnectionRepository;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasException;
import com.kamalkavin96.backend.mongodb.atlas.explorer.AtlasExplorerController;
import com.kamalkavin96.backend.mongodb.atlas.sync.dto.AtlasAccountSyncResult;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.function.BiConsumer;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AtlasJobsTest {
    @Test
    void rejectsConcurrentRunAndReportsPartialResults() throws Exception {
        var service = mock(AtlasAccountSyncService.class);
        var jobs = new AtlasSyncJobs(service);
        var started = new CountDownLatch(1);
        var release = new CountDownLatch(1);
        var result = mock(AtlasAccountSyncResult.class);
        when(result.syncStatus()).thenReturn(AtlasSyncStatus.PARTIAL_SUCCESS);
        when(service.syncAllAccounts(any())).thenAnswer(call -> {
            BiConsumer<Integer, Integer> progress = call.getArgument(0);
            progress.accept(0, 1);
            started.countDown();
            release.await(3, TimeUnit.SECONDS);
            progress.accept(1, 1);
            return List.of(result);
        });
        try {
            var job = jobs.start();
            assertTrue(started.await(3, TimeUnit.SECONDS));
            assertEquals(1, jobs.list().getFirst().total());
            assertThrows(AtlasConflictException.class, jobs::start);
            release.countDown();
            for (int i = 0; i < 200 && jobs.list().getFirst().finishedAt() == null; i++) Thread.sleep(10);
            var completed = jobs.list().getFirst();
            assertEquals(job.id(), completed.id());
            assertEquals(AtlasSyncStatus.PARTIAL_SUCCESS, completed.status());
            assertEquals(1, completed.partial());
            assertEquals(1, completed.completed());
        } finally {
            release.countDown();
            jobs.stop();
        }
    }

    @Test
    void historyEndpointStartsEmpty() throws Exception {
        var jobs = new AtlasSyncJobs(mock(AtlasAccountSyncService.class));
        try {
            var mvc = org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup(jobs).build();
            var response = mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                    .get("/api/v1/mongodb/atlas/sync-jobs")).andReturn().getResponse();
            assertEquals(200, response.getStatus());
            assertEquals("[]", response.getContentAsString());
        } finally {
            jobs.stop();
        }
    }

    @Test
    void explorerRejectsWrongProfileOrKeyBeforeLookup() {
        var profiles = mock(AtlasClusterConnectionRepository.class);
        var accounts = mock(AtlasAccountRepository.class);
        var clients = mock(AtlasMongoClientFactory.class);
        var id = UUID.randomUUID();
        String key = UUID.randomUUID().toString();
        var explorer = new AtlasExplorerController(accounts, profiles, clients, id.toString(), key);
        var selection = new AtlasExplorerController.Selection(id, null, null, 0, false);
        assertThrows(AtlasException.class, () -> explorer.browse(UUID.randomUUID(), selection, "wrong"));
        var other = new AtlasExplorerController.Selection(UUID.randomUUID(), null, null, 0, false);
        assertThrows(AtlasException.class, () -> explorer.browse(UUID.randomUUID(), other, key));
        verifyNoInteractions(profiles, accounts, clients);
    }
}
