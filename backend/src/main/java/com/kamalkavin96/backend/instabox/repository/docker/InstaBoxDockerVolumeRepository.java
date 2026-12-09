package com.kamalkavin96.backend.instabox.repository.docker;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.instabox.entity.docker.InstaBoxDockerVolumeEntity;

public interface InstaBoxDockerVolumeRepository
        extends JpaRepository<InstaBoxDockerVolumeEntity, Long> {

    List<InstaBoxDockerVolumeEntity> findAllByMachineId(
            String machineId);

    List<InstaBoxDockerVolumeEntity> findAllByVolumeName(
            String volumeName);

    List<InstaBoxDockerVolumeEntity> findAllByMachineIdAndVolumeNameIn(
            String machineId, List<String> volumeNames);

    Optional<InstaBoxDockerVolumeEntity> findByMachineIdAndVolumeName(
            String machineId, String volumeName);

    boolean existsByMachineIdAndVolumeName(
            String machineId, String volumeName);

    @Modifying
    @Transactional
    @Query("""
            DELETE FROM InstaBoxDockerVolumeEntity e
            WHERE e.machineId = :machineId
            """)
    void deleteAllByMachineId(
            @Param("machineId") String machineId);

    @Modifying
    @Transactional
    @Query("""
            DELETE FROM InstaBoxDockerVolumeEntity e
            WHERE e.machineId = :machineId
            AND e.volumeName IN :volumeNames
            """)
    void deleteAllByMachineIdAndVolumeNameIn(
            @Param("machineId") String machineId,
            @Param("volumeNames") List<String> volumeNames);
}