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

    long countByPinnedTrue();
}
