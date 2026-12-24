package com.kamalkavin96.backend.hosting.inventory;
import java.util.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
public interface HostingAccountRepository extends JpaRepository<HostingAccount,UUID> { List<HostingAccount> findByProviderOrderByNameAsc(String provider); boolean existsByAwsAccountId(Long id); }
