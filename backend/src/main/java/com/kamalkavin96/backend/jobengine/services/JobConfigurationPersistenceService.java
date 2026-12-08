package com.kamalkavin96.backend.jobengine.services;

import java.util.HashMap;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.jobengine.entity.JobConfigurationEntity;
import com.kamalkavin96.backend.jobengine.enums.JobConfigurationScope;
import com.kamalkavin96.backend.jobengine.repository.JobConfigurationRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class JobConfigurationPersistenceService {

    private static final String SCOPE_ID =
            "job-engine";

    private static final String CONFIG_KEY =
            "runtime-settings";

    private final JobConfigurationRepository repository;

    // =====================================================
    // LOAD OVERRIDES
    // =====================================================

    @Transactional(readOnly = true)
    public Map<String, Object> loadOverrides() {

        return repository

                .findByConfigScopeAndScopeIdAndConfigKey(

                        JobConfigurationScope.GLOBAL,

                        SCOPE_ID,

                        CONFIG_KEY)

                .filter(entity ->
                        Boolean.TRUE.equals(entity.getEnabled()))

                .map(JobConfigurationEntity::getConfigValue)

                .map(HashMap::new)

                .orElseGet(HashMap::new);
    }

    // =====================================================
    // SAVE OVERRIDES
    // =====================================================

    @Transactional
    public void saveOverrides(

            Map<String, Object> overrides,

            String updatedBy) {

        JobConfigurationEntity entity = repository

                .findByConfigScopeAndScopeIdAndConfigKey(

                        JobConfigurationScope.GLOBAL,

                        SCOPE_ID,

                        CONFIG_KEY)

                .orElseGet(() ->

                        JobConfigurationEntity.builder()

                                .configScope(
                                        JobConfigurationScope.GLOBAL)

                                .scopeId(SCOPE_ID)

                                .configKey(CONFIG_KEY)

                                .description(
                                        "Job engine runtime configuration overrides")

                                .enabled(true)

                                .build());

        entity.setConfigValue(
                new HashMap<>(overrides));

        entity.setEnabled(true);

        entity.setUpdatedBy(updatedBy);

        repository.saveAndFlush(entity);
    }

    // =====================================================
    // RESET OVERRIDES
    // =====================================================

    @Transactional
    public void resetOverrides(String updatedBy) {

        repository

                .findByConfigScopeAndScopeIdAndConfigKey(

                        JobConfigurationScope.GLOBAL,

                        SCOPE_ID,

                        CONFIG_KEY)

                .ifPresent(entity -> {

                    entity.setConfigValue(
                            new HashMap<>());

                    entity.setEnabled(true);

                    entity.setUpdatedBy(updatedBy);
                });
    }
}