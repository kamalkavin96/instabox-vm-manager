package com.kamalkavin96.backend.instabox.terminal.library;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface WorkspaceItemRepository extends JpaRepository<WorkspaceItem, String> {
    List<WorkspaceItem> findByOwnerAndKindNotOrderByPinnedDescNameAsc(String owner, String kind);

    long countByOwnerAndKindNot(String owner, String kind);

    Optional<WorkspaceItem> findByIdAndOwner(String id, String owner);
}
