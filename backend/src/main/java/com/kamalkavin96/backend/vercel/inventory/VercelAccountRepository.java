package com.kamalkavin96.backend.vercel.inventory;

import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface VercelAccountRepository extends JpaRepository<VercelAccount,UUID> {
    Optional<VercelAccount> findByRemoteUserId(String remoteUserId);
}
