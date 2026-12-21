package com.kamalkavin96.backend.render.inventory;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
public interface RenderResourceRepository extends JpaRepository<RenderResource,UUID> {
 java.util.Optional<RenderResource> findByOwnerIdAndKindAndRemoteId(String ownerId,String kind,String remoteId);
 java.util.List<RenderResource> findByOwnerId(String ownerId);
 java.util.List<RenderResource> findByAccountId(UUID accountId); 
 java.util.List<RenderResource> findByKind(String kind);
}
