package com.kamalkavin96.backend.render.inventory;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
public interface RenderActivityRepository extends JpaRepository<RenderActivity,UUID> {
 java.util.List<RenderActivity> findTop100ByOrderByCreatedAtDesc();
}
