package com.kamalkavin96.backend.vercel.inventory;

import java.util.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface VercelCredentialRepository extends JpaRepository<VercelCredential,UUID> {
    
}
