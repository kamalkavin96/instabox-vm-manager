package com.kamalkavin96.schedular.instabox.repository;

import com.kamalkavin96.schedular.instabox.entity.InstaboxOrganizationEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface InstaboxOrganizationRepository extends JpaRepository<InstaboxOrganizationEntity, Long> {
    Optional<InstaboxOrganizationEntity> findByOrganizationId(String organizationId);

    boolean existsByOrganizationId(String organizationId);
}
