package com.kamalkavin96.backend.instabox.terminal.library;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "instabox_ssh_workspace_item", indexes = @Index(name = "idx_ssh_workspace_owner", columnList = "owner_id"))
public class WorkspaceItem {
    @Id
    @Column(length = 36)
    String id;
    @Column(name = "owner_id", nullable = false, length = 255)
    String owner;
    @Version
    Long revision;
    @Column(nullable = false, length = 16)
    String kind;
    @Column(nullable = false, length = 120)
    String name;
    @Column(nullable = false, length = 80)
    String category;
    @Column(nullable = false, length = 32)
    String icon;
    @Column(nullable = false, length = 1000)
    String description;
    @Column(nullable = false, length = 50)
    String version;
    @Column(nullable = false, length = 16)
    String mode;
    @Column(nullable = false, columnDefinition = "text")
    String content;
    @Column(nullable = false)
    boolean pinned;
    @Column(name = "created_at", nullable = false)
    Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    Instant updatedAt;
    @ElementCollection
    @CollectionTable(name = "instabox_ssh_workspace_step", joinColumns = @JoinColumn(name = "item_id"))
    @OrderColumn(name = "step_order")
    List<ScriptStep> steps = new ArrayList<>();

    protected WorkspaceItem() {
    }
}
