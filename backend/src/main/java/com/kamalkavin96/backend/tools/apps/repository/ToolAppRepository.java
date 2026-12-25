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

    @Query("""
        select a.id from ToolApp a
        where a.monitorEnabled=true and a.healthUrl in :urls
        and (a.nextCheckAt is null or a.nextCheckAt<=:now)
        and (a.probeLeaseUntil is null or a.probeLeaseUntil<=:now)
        order by a.nextCheckAt asc,a.id asc
        """)
    List<UUID> due(@Param("urls") Collection<String> urls,@Param("now") Instant now,Pageable pageable);
}
