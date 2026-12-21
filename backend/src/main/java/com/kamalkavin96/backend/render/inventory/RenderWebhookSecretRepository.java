package com.kamalkavin96.backend.render.inventory;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
public interface RenderWebhookSecretRepository extends JpaRepository<RenderWebhookSecret,UUID> {
 java.util.Optional<RenderWebhookSecret> findByOwnerId(String ownerId);
}
