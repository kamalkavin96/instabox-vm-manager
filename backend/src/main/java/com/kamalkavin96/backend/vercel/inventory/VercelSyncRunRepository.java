package com.kamalkavin96.backend.vercel.inventory;

import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface VercelSyncRunRepository extends JpaRepository<VercelSyncRun,UUID> {
    List<VercelSyncRun> findTop50ByOrderByStartedAtDesc();
    List<VercelSyncRun> findTop50ByTargetIdOrderByStartedAtDesc(UUID targetId);
    List<VercelSyncRun> findByCompletedAtIsNull();
}
