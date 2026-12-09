package com.kamalkavin96.backend.instabox.repository.docker;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.instabox.entity.docker.InstaBoxDockerImageEntity;

public interface InstaBoxDockerImageRepository
        extends JpaRepository<InstaBoxDockerImageEntity, Long> {

    List<InstaBoxDockerImageEntity> findAllByMachineId(
            String machineId);

    List<InstaBoxDockerImageEntity> findAllByRepository(
            String repository);

    List<InstaBoxDockerImageEntity> findAllByMachineIdAndImageIdIn(
            String machineId, List<String> imageIds);

    Optional<InstaBoxDockerImageEntity> findByMachineIdAndImageId(
            String machineId, String imageId);

    boolean existsByMachineIdAndImageId(
            String machineId, String imageId);

    @Modifying
    @Transactional
    @Query("""
            DELETE FROM InstaBoxDockerImageEntity e
            WHERE e.machineId = :machineId
            """)
    void deleteAllByMachineId(
            @Param("machineId") String machineId);

    @Modifying
    @Transactional
    @Query("""
            DELETE FROM InstaBoxDockerImageEntity e
            WHERE e.machineId = :machineId
            AND e.imageId IN :imageIds
            """)
    void deleteAllByMachineIdAndImageIdIn(
            @Param("machineId") String machineId,
            @Param("imageIds") List<String> imageIds);
}