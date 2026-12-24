package com.kamalkavin96.backend.huggingface.entity;

import jakarta.persistence.*;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

@Entity
@Table(
    name = "huggingface_spaces",
    uniqueConstraints = {
        @UniqueConstraint( name = "uk_hf_account_space", columnNames = {"account_id", "space_id"})
    },
    indexes = {
        @Index(name = "idx_hf_space_account", columnList = "account_id")
    }
)
@Data
@NoArgsConstructor
@AllArgsConstructor
public class HuggingFaceSpaceEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false)
    private String accountId;

    @Column(name = "internal_id")
    private String internalId;

    @Column(name = "space_id", nullable = false)
    private String spaceId;

    @Column(name = "space_name")
    private String spaceName;

    @Column(name = "author")
    private String author;

    @Column(name = "sha")
    private String sha;

    @Column(name = "sdk")
    private String sdk;

    @Column(name = "private_space")
    private Boolean privateSpace;

    @Column(name = "visibility")
    private String visibility;

    @Column(name = "disabled")
    private Boolean disabled;

    @Column(name = "likes")
    private Long likes;

    @Column(name = "trending_score")
    private Long trendingScore;

    @Column(name = "used_storage")
    private Long usedStorage;

    @Column(name = "host", length = 2048)
    private String host;

    @Column(name = "subdomain")
    private String subdomain;

    // Card information
    @Column(name = "title")
    private String title;

    @Column(name = "emoji")
    private String emoji;

    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    @Column(name = "color_from")
    private String colorFrom;

    @Column(name = "color_to")
    private String colorTo;

    @Column(name = "sdk_version")
    private String sdkVersion;

    @Column(name = "app_file")
    private String appFile;

    @Column(name = "app_port")
    private Integer appPort;

    @Column(name = "license")
    private String license;

    @Column(name = "pinned")
    private Boolean pinned;

    // Runtime information
    @Column(name = "stage")
    private String stage;

    @Column(name = "current_hardware")
    private String currentHardware;

    @Column(name = "requested_hardware")
    private String requestedHardware;

    @Column(name = "sleep_time")
    private Integer sleepTime;

    @Column(name = "storage")
    private String storage;

    @Column(name = "current_replicas")
    private Integer currentReplicas;

    @Column(name = "requested_replicas")
    private Integer requestedReplicas;

    // Additional metadata
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "tags", columnDefinition = "jsonb")
    private List<String> tags;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "models", columnDefinition = "jsonb")
    private List<String> models;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "datasets", columnDefinition = "jsonb")
    private List<String> datasets;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "space_details", columnDefinition = "jsonb")
    private Map<String, Object> spaceDetails;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "runtime_details", columnDefinition = "jsonb")
    private Map<String, Object> runtimeDetails;

    // Timestamps
    @Column(name = "space_created_at")
    private OffsetDateTime spaceCreatedAt;

    @Column(name = "space_updated_at")
    private OffsetDateTime spaceUpdatedAt;

    // Cloud Manager metadata is independent of upstream and never overwritten by sync.
    // Dedicated local-info updates use an explicit native UPDATE statement.
    @Column(name = "manager_alias", length = 120, updatable = false)
    private String managerAlias;

    @Column(name = "manager_description", columnDefinition = "TEXT", updatable = false)
    private String managerDescription;

    @Column(name = "synced_at")
    private OffsetDateTime syncedAt;
}
