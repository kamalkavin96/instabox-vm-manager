package com.kamalkavin96.backend.aiven.repository;

import com.kamalkavin96.backend.aiven.entity.AivenServiceEntity;

import java.util.List;

public interface AivenServiceRepository extends AivenBaseServiceRepository<AivenServiceEntity> {
    List<AivenServiceEntity> findAllByServiceType(String serviceType);

    List<AivenServiceEntity> findAllByState(String state);

    long countByServiceType(String serviceType);

    long countByState(String state);
}
