package com.kamalkavin96.backend.gcp.repository.project;

import com.kamalkavin96.backend.gcp.entity.project.GcpProjectEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GcpProjectRepository
        extends JpaRepository<GcpProjectEntity, Long> {

    List<GcpProjectEntity> findAllByOrderByDisplayNameAsc();

    List<GcpProjectEntity>
        findByAccountIdOrderByDisplayNameAsc(
            Long accountId
        );

    Optional<GcpProjectEntity>
        findByAccountIdAndProjectNumber(
            Long accountId,
            String projectNumber
        );

    Optional<GcpProjectEntity>
        findByAccountIdAndProjectId(
            Long accountId,
            String projectId
        );

    List<GcpProjectEntity>
        findByAccountIdAndParentOrderByDisplayNameAsc(
            Long accountId,
            String parent
        );

    List<GcpProjectEntity>
        findByAccountIdAndStateOrderByDisplayNameAsc(
            Long accountId,
            String state
        );

    long countByAccountId(Long accountId);

    long countByAccountIdAndParent(
        Long accountId,
        String parent
    );

    void deleteByAccountId(Long accountId);
}