package com.kamalkavin96.backend.tools.apps.repository;

import com.kamalkavin96.backend.tools.apps.entity.ToolApp;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.*;

public interface ToolAppRepository extends JpaRepository<ToolApp,UUID>, JpaSpecificationExecutor<ToolApp> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from ToolApp a where a.id=:id")
    Optional<ToolApp> lockById(@Param("id") UUID id);

    @Query("select a.tags, count(a) from ToolApp a group by a.tags")
    List<Object[]> tagCounts();

    @Query("select a.category, count(a) from ToolApp a group by a.category")
    List<Object[]> categoryCounts();

    @Query("select a.providerId, count(a) from ToolApp a group by a.providerId")
    List<Object[]> providerCounts();

    @Query("select a.environment, count(a) from ToolApp a group by a.environment")
    List<Object[]> environmentCounts();

    @Query("select a.region, count(a) from ToolApp a group by a.region")
    List<Object[]> regionCounts();

    @Query("select a.hostingAccount, count(a) from ToolApp a group by a.hostingAccount")
    List<Object[]> accountCounts();

    @Query("select a.hostingResource, count(a) from ToolApp a group by a.hostingResource")
    List<Object[]> resourceCounts();

    @Query("select count(a) from ToolApp a where a.description <> ''")
    long countWithDescription();

    @Query("select count(a) from ToolApp a where a.logoVersion is not null")
    long countWithLogo();

    @Query("""
        select a.id from ToolApp a
        where a.monitorEnabled=true and a.healthUrl in :urls
        and (a.nextCheckAt is null or a.nextCheckAt<=:now)
        and (a.probeLeaseUntil is null or a.probeLeaseUntil<=:now)
        order by a.nextCheckAt asc,a.id asc
        """)
    List<UUID> due(@Param("urls") Collection<String> urls,@Param("now") Instant now,Pageable pageable);
}
