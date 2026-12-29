package com.kamalkavin96.schedular.jobs.coordination;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.http.HttpStatus;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.jupiter.api.Assertions.*;

class ProviderResourceLockTest {
    @Test void keyIsStableAndProviderScoped() {
        long key=ProviderResourceLock.lockKey("instabox","m_test");
        assertEquals(key,ProviderResourceLock.lockKey("instabox","m_test"));
        assertNotEquals(key,ProviderResourceLock.lockKey("oracle","m_test"));
        assertNotEquals(key,ProviderResourceLock.lockKey("instabox","m_other"));
        assertThrows(IllegalArgumentException.class,() -> ProviderResourceLock.lockKey("","m_test"));
    }

    @Test
    @EnabledIfEnvironmentVariable(named="SCHEDULER_TEST_JDBC_URL",matches=".+")
    void independentConnectionsExcludeOneAnotherAndRelease() throws Exception {
        String url=System.getenv("SCHEDULER_TEST_JDBC_URL");
        String user=System.getenv("SCHEDULER_TEST_DB_USER");
        String password=System.getenv("SCHEDULER_TEST_DB_PASS");
        assertNotNull(user); assertNotNull(password);
        var one=new ProviderResourceLock(url,user,password,2);
        var two=new ProviderResourceLock(url,user,password,2);
        String id=java.util.UUID.randomUUID().toString();
        var acquired=new CountDownLatch(1);
        var release=new CountDownLatch(1);
        var failure=new AtomicReference<Throwable>();
        Thread owner=Thread.startVirtualThread(() -> {
            try { one.withLock("test",id,() -> {
                acquired.countDown();
                try { assertTrue(release.await(15,TimeUnit.SECONDS)); }
                catch (InterruptedException e) { Thread.currentThread().interrupt(); throw new AssertionError(e); }
                return null;
            }); } catch(Throwable t) { failure.set(t); }
        });
        try {
            assertTrue(acquired.await(15,TimeUnit.SECONDS));
            var busy=assertThrows(ProviderResourceLock.Unavailable.class,() -> two.withLock("test",id,() -> fail("Lock was not exclusive")));
            assertEquals(HttpStatus.CONFLICT,busy.getStatusCode());
        } finally { release.countDown(); owner.join(20000); }
        assertFalse(owner.isAlive()); assertNull(failure.get());
        assertEquals("ok",two.withLock("test",id,() -> two.withLock("test",id,() -> "ok")));
        assertThrows(IllegalStateException.class,() -> one.withLock("test",id,() -> { throw new IllegalStateException(); }));
        assertEquals("released",two.withLock("test",id,() -> "released"));
    }
}
