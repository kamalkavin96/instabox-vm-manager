package com.kamalkavin96.backend.tools.useful.repository;

import com.kamalkavin96.backend.tools.useful.entity.UsefulApp;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;

public interface UsefulAppRepository extends JpaRepository<UsefulApp,UUID>, JpaSpecificationExecutor<UsefulApp> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from UsefulApp a where a.id=:id")
    Optional<UsefulApp> lockById(@Param("id") UUID id);

    @Query("select a.category, count(a) from UsefulApp a group by a.category")
    List<Object[]> categoryCounts();

    @Query("select a.tags, count(a) from UsefulApp a group by a.tags")
    List<Object[]> tagCounts();

    @Query("select count(a) from UsefulApp a where a.description <> ''")
    long countWithDescription();

    @Query("select count(a) from UsefulApp a where a.logoVersion is not null")
    long countWithLogo();

    long countByPinnedTrue();
}
