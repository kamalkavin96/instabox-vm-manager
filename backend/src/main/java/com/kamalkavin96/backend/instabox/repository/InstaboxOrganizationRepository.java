package com.kamalkavin96.backend.instabox.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.kamalkavin96.backend.instabox.entity.InstaboxOrganizationEntity;

public interface InstaboxOrganizationRepository extends JpaRepository<InstaboxOrganizationEntity, Long>{

    Optional<InstaboxOrganizationEntity> findByOrganizationId(String organizationId);

    boolean existsByOrganizationId(String organizationId);

}
