package com.kamalkavin96.backend.azure.inventory;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;
public interface AzureNodeRepository extends JpaRepository<AzureNode,UUID>,JpaSpecificationExecutor<AzureNode>{
 List<AzureNode> findByAccountIdAndKind(UUID accountId,String kind);
 List<AzureNode> findByAccountIdAndSubscriptionIdAndKind(UUID accountId,String subscriptionId,String kind);
 List<AzureNode> findByGroupIdAndKind(UUID groupId,String kind);
 long countByAccountIdAndKindAndAvailability(UUID accountId,String kind,String availability);
 @Modifying @Query("delete from AzureNode n where n.accountId=:id") void removeAccount(@Param("id") UUID id);
 @Modifying @Query("update AzureNode n set n.availability='MISSING' where n.accountId=:account and n.subscriptionId=:subscription") void missingSubscription(@Param("account") UUID account,@Param("subscription") String subscription);
 @Modifying @Query("update AzureNode n set n.availability='MISSING' where n.groupId=:group or n.id=:group") void missingGroup(@Param("group") UUID group);
}
