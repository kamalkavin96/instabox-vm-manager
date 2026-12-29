package com.kamalkavin96.schedular.application.repository;

import com.kamalkavin96.schedular.application.entity.ApplicationHeartbeatEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

public interface ApplicationHeartbeatRepository
        extends JpaRepository<ApplicationHeartbeatEntity, String> {
    // Atomic upsert: one row per application, even with multiple scheduler replicas.
    @Transactional
    @Modifying
    @Query(value = """
            INSERT INTO application_heartbeats (application_name, last_heartbeat_at)
            VALUES ('job-scheduler', CURRENT_TIMESTAMP)
            ON CONFLICT (application_name) DO UPDATE
            SET last_heartbeat_at = GREATEST(
                application_heartbeats.last_heartbeat_at, EXCLUDED.last_heartbeat_at)
            """, nativeQuery = true)
    void recordJobSchedulerHeartbeat();
}
