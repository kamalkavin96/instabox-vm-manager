package com.kamalkavin96.backend.mongodb.atlas.sync;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasException;

import com.kamalkavin96.backend.mongodb.atlas.config.AtlasProperties;
import java.util.concurrent.Semaphore;
import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.UUID;
import java.util.function.Supplier;

import javax.sql.DataSource;

@Slf4j
@Service
public class AtlasDatabaseLockService {
    private static final String LOCK_NAMESPACE = "mongodb-atlas-account:";
    private static final String ACQUIRE_LOCK_SQL = "SELECT pg_try_advisory_lock(?)";
    private static final String RELEASE_LOCK_SQL = "SELECT pg_advisory_unlock(?)";
    private final DataSource dataSource;

    private final Semaphore permits;

    public AtlasDatabaseLockService(DataSource dataSource, AtlasProperties properties,
            @Value("${spring.datasource.hikari.maximum-pool-size:10}") int poolSize) {
        this.dataSource = dataSource;
        // Each advisory lock holds one session while persistence needs a second session.
        this.permits = new Semaphore(Math.min(properties.getSync().getMaxConcurrency(), poolSize / 2));
    }

    public <T> T execute(UUID accountId, Supplier<T> operation) {
        if (!permits.tryAcquire()) {
            throw new AtlasConflictException("ATLAS_BUSY", "Atlas operations are busy. Retry shortly.");
        }
        try {
            return executeLocked(accountId, operation);
        } finally {
            permits.release();
        }
    }

    private <T> T executeLocked(UUID accountId, Supplier<T> operation) {
        long lockKey = generateLockKey(accountId);
        try (Connection connection = dataSource.getConnection()) {
            boolean acquired = executeLockQuery(connection, ACQUIRE_LOCK_SQL, lockKey);
            if (!acquired) {
                throw new AtlasConflictException(
                        "ATLAS_SYNC_IN_PROGRESS", "Another operation is running for this Atlas account");
            }
            try {
                return operation.get();
            } finally {
                releaseLock(connection, lockKey);
            }
        } catch (SQLException exception) {
            log.error("Atlas database lock failed: accountId={}, sqlState={}", accountId, exception.getSQLState());
            throw new AtlasException(
                    "ATLAS_DATABASE_LOCK_ERROR",
                    "Unable to coordinate Atlas operation",
                    HttpStatus.SERVICE_UNAVAILABLE);
        }
    }

    private boolean executeLockQuery(Connection connection, String sql, long lockKey) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setLong(1, lockKey);
            statement.setQueryTimeout(5);
            try (ResultSet resultSet = statement.executeQuery()) {
                return resultSet.next() && resultSet.getBoolean(1);
            }
        }
    }

    private void releaseLock(Connection connection, long lockKey) {
        try {
            boolean released = executeLockQuery(connection, RELEASE_LOCK_SQL, lockKey);
            if (!released) {
                throw new SQLException("Advisory lock was not released");
            }
        } catch (SQLException exception) {
            log.error("Atlas advisory lock release failed");
            // Do not return a potentially locked session
            // to the connection pool.
            try {
                connection.abort(Runnable::run);
            } catch (SQLException | RuntimeException abortException) {
                throw new AtlasException(
                        "ATLAS_LOCK_CLEANUP_ERROR",
                        "Unable to safely release Atlas database lock",
                        HttpStatus.SERVICE_UNAVAILABLE);
            }
        }
    }

    private long generateLockKey(UUID accountId) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest((LOCK_NAMESPACE + accountId).getBytes(StandardCharsets.UTF_8));
            return ByteBuffer.wrap(hash).getLong();
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable", exception);
        }
    }
}
