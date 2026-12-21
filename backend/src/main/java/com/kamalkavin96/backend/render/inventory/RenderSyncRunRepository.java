package com.kamalkavin96.backend.render.inventory;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
public interface RenderSyncRunRepository extends JpaRepository<RenderSyncRun,UUID> {
 java.util.List<RenderSyncRun> findTop100ByOrderByStartedAtDesc();
 java.util.List<RenderSyncRun> findTop100ByTargetIdOrderByStartedAtDesc(UUID targetId);
 @org.springframework.data.jpa.repository.Modifying
 @org.springframework.transaction.annotation.Transactional
 @org.springframework.data.jpa.repository.Query("delete from RenderSyncRun r where r.completedAt is not null and r.status not in ('QUEUED','RUNNING') and not exists (select e.id from RenderWebhookInbox e where e.runId = r.id and e.status = 'SYNC_QUEUED')")
 int clearCompleted();
 @org.springframework.data.jpa.repository.Modifying
 @org.springframework.transaction.annotation.Transactional
 @org.springframework.data.jpa.repository.Query("delete from RenderSyncRun r where r.completedAt is not null and r.status not in ('QUEUED','RUNNING') and not exists (select e.id from RenderWebhookInbox e where e.runId = r.id and e.status = 'SYNC_QUEUED') and r.targetId = :targetId")
 int clearCompleted(@org.springframework.data.repository.query.Param("targetId") UUID targetId);
 java.util.List<RenderSyncRun> findByStatusIn(java.util.Collection<String> statuses);
 java.util.Optional<RenderSyncRun> findFirstByStatusOrderByStartedAtAsc(String status);
}
