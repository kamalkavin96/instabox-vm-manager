package com.kamalkavin96.backend.huggingface.services;

import java.io.IOException;
import java.io.StringReader;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class HuggingFaceSpaceLogTest {
    @Test void boundedLineReadingHandlesCrlfAndEof() throws Exception {
        var input = new StringReader("data: hello\r\n\nlast");
        assertEquals("data: hello", HuggingFaceSpaceLogService.readLine(input));
        assertEquals("", HuggingFaceSpaceLogService.readLine(input));
        assertEquals("last", HuggingFaceSpaceLogService.readLine(input));
        assertNull(HuggingFaceSpaceLogService.readLine(input));
    }

    @Test void rejectsOversizedLogLine() {
        assertThrows(IOException.class, () -> HuggingFaceSpaceLogService.readLine(
                new StringReader("x".repeat(HuggingFaceSpaceLogService.EVENT_LIMIT + 1))));
    }

    @Test void healthyRelayHasNoFixedDeadlineAndRevocationCancelsConnection() throws Exception {
        var client = org.mockito.Mockito.mock(com.kamalkavin96.backend.huggingface.client.HuggingFaceSpaceOperationsClient.class);
        var target = new HuggingFaceSpaceAccess.Target("owner/demo", "test-token");
        var pending = new java.util.concurrent.CompletableFuture<java.net.http.HttpResponse<java.io.InputStream>>();
        org.mockito.Mockito.when(client.openLogs(target, "build", 200)).thenReturn(pending);
        var checks = new java.util.concurrent.atomic.AtomicInteger();
        var rechecked = new java.util.concurrent.CountDownLatch(1);
        var service = new HuggingFaceSpaceLogService(client, tools.jackson.databind.json.JsonMapper.builder().build());
        try {
            var emitter = service.open(target, "build", 200, () -> {
                if (checks.incrementAndGet() == 1) return true;
                rechecked.countDown();
                return false;
            });
            assertEquals(Long.valueOf(0L), emitter.getTimeout());
            assertTrue(rechecked.await(10, java.util.concurrent.TimeUnit.SECONDS), "authorization should be rechecked during the connection");
            long until = System.nanoTime() + java.util.concurrent.TimeUnit.SECONDS.toNanos(2);
            while (!pending.isCancelled() && System.nanoTime() < until) Thread.sleep(20);
            assertTrue(pending.isCancelled(), "revocation must close the pending provider request");
        } finally {
            service.shutdown();
        }
    }
}
