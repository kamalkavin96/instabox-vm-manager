package com.kamalkavin96.backend.application.repository;

import com.kamalkavin96.backend.application.entity.ApplicationHeartbeatEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApplicationHeartbeatRepository
        extends JpaRepository<ApplicationHeartbeatEntity, String> {
}
