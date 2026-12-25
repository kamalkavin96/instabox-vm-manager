package com.kamalkavin96.backend.tools.useful.repository;

import com.kamalkavin96.backend.tools.useful.entity.UsefulAppLogo;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface UsefulAppLogoRepository extends JpaRepository<UsefulAppLogo,UUID> {}
