package com.kamalkavin96.backend.hosting.inventory;
import java.util.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
public interface HostingScopeRepository extends JpaRepository<HostingScope,UUID> { List<HostingScope> findBySyncStatus(String status); List<HostingScope> findByAccountIdOrderByNameAsc(UUID accountId); Optional<HostingScope> findByAccountIdAndRemoteId(UUID accountId,String remoteId); }
