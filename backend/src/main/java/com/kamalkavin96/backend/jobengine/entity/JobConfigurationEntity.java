package com.kamalkavin96.backend.jobengine.entity;

import com.kamalkavin96.backend.jobengine.enums.JobConfigurationScope;

import jakarta.persistence.*;

import lombok.*;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "job_configurations", uniqueConstraints = {
        @UniqueConstraint(name = "uk_job_config_scope_key", columnNames = {
                "config_scope",
                "scope_id",
                "config_key"
        })
})
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobConfigurationEntity extends JobBaseEntity {

    @Enumerated(EnumType.STRING)
    @Column(name = "config_scope", nullable = false, length = 30)
    private JobConfigurationScope configScope;

    @Column(name = "scope_id", nullable = false, length = 255)
    private String scopeId;

    @Column(name = "config_key", nullable = false, length = 150)
    private String configKey;

    @JdbcTypeCode(SqlTypes.JSON)
    @Builder.Default
    @Column(name = "config_value", nullable = false)
    private Map<String, Object> configValue = new HashMap<>();

    @Column(name = "description", length = 2000)
    private String description;

    @Builder.Default
    @Column(name = "enabled", nullable = false)
    private Boolean enabled = true;

    @Column(name = "updated_by", length = 255)
    private String updatedBy;
}