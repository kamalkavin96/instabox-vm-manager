package com.kamalkavin96.backend.render.inventory;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
public interface RenderCredentialRepository extends JpaRepository<RenderCredential,UUID> {
 java.util.Optional<RenderCredential> findByOwnerId(String ownerId);
 java.util.List<RenderCredential> findByAccountId(UUID accountId);
}
