package com.kamalkavin96.schedular.jobs.coordination;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.HashSet;
import java.util.Properties;
import java.util.Set;
import java.util.concurrent.Semaphore;
import java.util.function.Supplier;

/** A non-blocking, session-owned PostgreSQL lock shared by independently deployed processes. */
@Component @Slf4j
public class ProviderResourceLock {
    private final String url;
    private final Properties credentials = new Properties();
    private final Semaphore capacity;
    // Only synchronous nesting for the same target is reentrant. No thread retains a lock when idle.
    private final ThreadLocal<Set<Long>> held = ThreadLocal.withInitial(HashSet::new);

    public ProviderResourceLock(@Value("${spring.datasource.url}") String url,
                                @Value("${spring.datasource.username}") String user,
                                @Value("${spring.datasource.password}") String password,
                                @Value("${scheduler.resource-lock-limit:${SCHEDULER_RESOURCE_LOCK_LIMIT:12}}") int limit) {
        if (!url.startsWith("jdbc:postgresql:") || limit < 1 || limit > 100)
            throw new IllegalArgumentException("Invalid PostgreSQL resource-lock configuration");
        this.url = url;
        credentials.setProperty("user",user);
        credentials.setProperty("password",password);
        credentials.setProperty("connectTimeout","10");
        credentials.setProperty("socketTimeout","120");
        credentials.setProperty("tcpKeepAlive","true");
        credentials.setProperty("ApplicationName","infrastructure-resource-lock");
        this.capacity = new Semaphore(limit,true);
    }

    /** Coordination failures happen before the guarded callback is invoked. */
    public static class Unavailable extends ResponseStatusException {
        public Unavailable(HttpStatus status, String message) { super(status,message); }
    }

    public <T> T withLock(String provider, String resource, Supplier<T> action) {
        long key = lockKey(provider,resource);
        Set<Long> owned = held.get();
        if (owned.contains(key)) return action.get();
        if (!capacity.tryAcquire()) {
            if (owned.isEmpty()) held.remove();
            throw new Unavailable(HttpStatus.TOO_MANY_REQUESTS,"Lifecycle coordination capacity reached");
        }
        Connection connection = null;
        try {
            // Deliberately physical, not the JPA pool: a provider call can use its own short
            // database transactions and commit intent before mutation without pool deadlock.
            connection = DriverManager.getConnection(url,(Properties)credentials.clone());
            try (var statement=connection.prepareStatement("select pg_try_advisory_lock(?)")) {
                statement.setLong(1,key);
                statement.setQueryTimeout(10);
                try (var result=statement.executeQuery()) {
                    if (!result.next() || !result.getBoolean(1))
                        throw new Unavailable(HttpStatus.CONFLICT,"Another lifecycle operation is active for this resource");
                }
            }
            owned.add(key);
            return action.get();
        } catch (SQLException failure) {
            log.warn("Lifecycle coordination unavailable: SQL state {}",failure.getSQLState());
            throw new Unavailable(HttpStatus.SERVICE_UNAVAILABLE,"Lifecycle coordination unavailable; no new request was authorized");
        } finally {
            owned.remove(key);
            if (owned.isEmpty()) held.remove();
            if (connection != null) {
                // A direct session close releases its advisory locks. Do not return it to a pool.
                try { connection.close(); }
                catch (SQLException failure) { log.warn("Lifecycle lock connection close failed: SQL state {}",failure.getSQLState()); }
            }
            capacity.release();
        }
    }

    static long lockKey(String provider,String resource) {
        if (provider == null || provider.isBlank() || resource == null || resource.isBlank())
            throw new IllegalArgumentException("Provider and resource are required");
        try {
            var digest=MessageDigest.getInstance("SHA-256");
            byte[] data=("infra-manager:resource-lock:v1\0"+provider+"\0"+resource).getBytes(StandardCharsets.UTF_8);
            return ByteBuffer.wrap(digest.digest(data)).getLong();
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException("SHA-256 unavailable",impossible);
        }
    }
}
