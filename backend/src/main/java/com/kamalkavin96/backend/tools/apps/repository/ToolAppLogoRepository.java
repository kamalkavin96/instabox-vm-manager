package com.kamalkavin96.backend.tools.apps.repository;

import com.kamalkavin96.backend.tools.apps.entity.ToolAppLogo;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface ToolAppLogoRepository extends JpaRepository<ToolAppLogo,UUID> {}
