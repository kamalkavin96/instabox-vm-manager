package com.kamalkavin96.schedular.jobs.repository;

import com.kamalkavin96.schedular.jobs.entity.ProviderJobEntity;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ProviderJobRepository extends JpaRepository<ProviderJobEntity, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select j from ProviderJobEntity j where j.id = :id")
    Optional<ProviderJobEntity> lock(@Param("id") String id);

    @Query("select distinct j.provider from ProviderJobEntity j where j.enabled = true")
    List<String> enabledProviders();

    List<ProviderJobEntity> findByProviderOrderByJobKey(String provider);
    List<ProviderJobEntity> findByEnabledTrue();
    List<ProviderJobEntity> findByProviderAndEnabledTrueOrderByJobKey(String provider);
    List<ProviderJobEntity> findByProviderAndWorkerOwner(String provider, String workerOwner);

    @Modifying
    @Query("""
            update ProviderJobEntity j set j.workerOwner=null, j.workerName=null, j.leaseUntil=null, j.status='DISABLED'
            where j.enabled=false and j.workerOwner is not null and j.leaseUntil < :now
            """)
    int clearExpiredDisabled(@Param("now") java.time.Instant now);

    @Modifying
    @Query(value = """
            insert into provider_jobs (id, provider, job_key, enabled, config, config_revision,
                status, run_count, last_processed_count, updated_at)
            values (:id, :provider, :key, false, cast('{}' as jsonb), 0, 'DISABLED', 0, 0, now())
            on conflict (id) do nothing
            """, nativeQuery = true)
    void seed(@Param("id") String id, @Param("provider") String provider, @Param("key") String key);
}
