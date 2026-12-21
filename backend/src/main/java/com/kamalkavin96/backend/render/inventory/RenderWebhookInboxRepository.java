package com.kamalkavin96.backend.render.inventory;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
public interface RenderWebhookInboxRepository extends JpaRepository<RenderWebhookInbox,UUID> {
 java.util.Optional<RenderWebhookInbox> findByDeliveryKey(String deliveryKey);
 java.util.List<RenderWebhookInbox> findTop50ByStatusOrderByReceivedAtAsc(String status);
 java.util.List<RenderWebhookInbox> findTop100ByOrderByReceivedAtDesc();
}
