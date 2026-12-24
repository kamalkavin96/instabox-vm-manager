package com.kamalkavin96.backend.hosting.inventory;
import java.util.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
public interface HostingResourceRepository extends JpaRepository<HostingResource,UUID>, JpaSpecificationExecutor<HostingResource> { List<HostingResource> findByScopeId(UUID scopeId); List<HostingResource> findByParentIdOrderByNameAsc(UUID parentId); List<HostingResource> findByAccountIdAndKindOrderByNameAsc(UUID accountId,String kind); List<HostingResource> findByKindOrderByNameAsc(String kind); @Modifying @Query("delete from HostingResource r where r.scopeId = :id") void deleteScope(@Param("id") UUID id); }
