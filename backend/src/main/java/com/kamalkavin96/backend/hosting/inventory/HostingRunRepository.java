package com.kamalkavin96.backend.hosting.inventory;
import java.util.*;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
public interface HostingRunRepository extends JpaRepository<HostingRun,UUID> { List<HostingRun> findTop50ByProviderOrderByStartedAtDesc(String provider); List<HostingRun> findByStatusIn(Collection<String> statuses); }
