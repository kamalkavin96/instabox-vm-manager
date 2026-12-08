package com.kamalkavin96.backend.jobengine.repository;

import com.kamalkavin96.backend.jobengine.entity.JobConfigurationEntity;
import com.kamalkavin96.backend.jobengine.enums.JobConfigurationScope;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JobConfigurationRepository
        extends JpaRepository<JobConfigurationEntity, Long> {

    Optional<JobConfigurationEntity> findByConfigScopeAndScopeIdAndConfigKey(
            JobConfigurationScope configScope,
            String scopeId,
            String configKey);

    List<JobConfigurationEntity> findByConfigScopeAndScopeId(
            JobConfigurationScope configScope,
            String scopeId);

    List<JobConfigurationEntity> findByConfigScopeAndEnabledTrue(
            JobConfigurationScope configScope);

    List<JobConfigurationEntity> findByEnabledTrue();
}