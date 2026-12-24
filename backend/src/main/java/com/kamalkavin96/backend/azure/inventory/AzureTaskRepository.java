package com.kamalkavin96.backend.azure.inventory;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.*;
import java.time.Instant;
public interface AzureTaskRepository extends JpaRepository<AzureTask,UUID>{
 List<AzureTask> findTop100ByOrderByStartedAtDesc();
 List<AzureTask> findTop15ByKindAndStatusAndNextPollLessThanEqualOrderByNextPollAsc(String kind,String status,Instant time);
 List<AzureTask> findByStatusIn(Collection<String> statuses);
 boolean existsByAccountIdAndKindAndStatusIn(UUID accountId,String kind,Collection<String> statuses);
}
