package com.kamalkavin96.backend.tools.apps.repository;

import com.kamalkavin96.backend.tools.apps.entity.ToolAppCheck;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.*;

public interface ToolAppCheckRepository extends JpaRepository<ToolAppCheck,UUID> {
    Page<ToolAppCheck> findByAppIdAndCheckGenerationAndCheckedAtGreaterThanEqualOrderByCheckedAtDescIdDesc(UUID appId,UUID checkGeneration,Instant since,Pageable page);
    @Query("""
        select c.status,count(c),avg(c.latencyMs),max(c.latencyMs)
        from ToolAppCheck c where c.appId=:id and c.checkGeneration=:generation and c.checkedAt>=:since group by c.status
        """)
    List<Object[]> summarize(@Param("id") UUID id,@Param("generation") UUID generation,@Param("since") Instant since);
    @Modifying @Query("delete from ToolAppCheck c where c.appId=:id")
    int deleteForApp(@Param("id") UUID id);
    @Modifying @Query("delete from ToolAppCheck c where c.checkedAt<:cutoff")
    int deleteBefore(@Param("cutoff") Instant cutoff);
}
