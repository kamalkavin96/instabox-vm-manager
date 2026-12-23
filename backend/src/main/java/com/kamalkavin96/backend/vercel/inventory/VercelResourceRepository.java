package com.kamalkavin96.backend.vercel.inventory;

import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface VercelResourceRepository extends JpaRepository<VercelResource,UUID>, JpaSpecificationExecutor<VercelResource> {
    List<VercelResource> findByParentIdAndKind(UUID parentId,VercelKind kind);
    List<VercelResource> findByParentId(UUID parentId);
    List<VercelResource> findByAccountId(UUID accountId);
    Optional<VercelResource> findByParentIdAndKindAndRemoteId(UUID parentId,VercelKind kind,String remoteId);
}
