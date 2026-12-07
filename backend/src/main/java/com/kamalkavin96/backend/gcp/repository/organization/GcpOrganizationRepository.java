package com.kamalkavin96.backend.gcp.repository.organization;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.kamalkavin96.backend.gcp.entity.organization.GcpOrganizationEntity;

public interface GcpOrganizationRepository
        extends JpaRepository<GcpOrganizationEntity, Long> {

    List<GcpOrganizationEntity> findAllByOrderByDisplayNameAsc();

    List<GcpOrganizationEntity>
            findByAccountIdOrderByDisplayNameAsc(Long accountId);

    Optional<GcpOrganizationEntity>
            findByAccountIdAndOrganizationId(
                    Long accountId,
                    String organizationId
            );

    long countByAccountId(Long accountId);

    void deleteByAccountId(Long accountId);
}