package com.kamalkavin96.backend.azure.inventory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
public interface AzureAccountRepository extends JpaRepository<AzureAccount,UUID>{
 List<AzureAccount> findAllByOrderByNameAsc();
 boolean existsByTenantIdAndClientId(String tenantId,String clientId);
}
