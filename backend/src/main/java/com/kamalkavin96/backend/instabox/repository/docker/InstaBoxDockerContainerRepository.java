package com.kamalkavin96.backend.instabox.repository.docker;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.instabox.entity.docker.InstaBoxDockerContainerEntity;

public interface InstaBoxDockerContainerRepository
        extends JpaRepository<InstaBoxDockerContainerEntity, Long> {

    List<InstaBoxDockerContainerEntity> findAllByMachineId(
            String machineId);

    List<InstaBoxDockerContainerEntity> findAllByMachineIdAndState(
            String machineId, String state);

    List<InstaBoxDockerContainerEntity> findAllByState(
            String state);

    Optional<InstaBoxDockerContainerEntity> findByMachineIdAndContainerId(
            String machineId, String containerId);

    boolean existsByMachineIdAndContainerId(
            String machineId, String containerId);

    @Modifying
    @Transactional
    @Query("""
            DELETE FROM InstaBoxDockerContainerEntity e
            WHERE e.machineId = :machineId
            """)
    void deleteAllByMachineId(
            @Param("machineId") String machineId);

    @Modifying
    @Transactional
    @Query("""
            DELETE FROM InstaBoxDockerContainerEntity e
            WHERE e.machineId = :machineId
            AND e.containerId IN :containerIds
            """)
    void deleteAllByMachineIdAndContainerIdIn(
            @Param("machineId") String machineId,
            @Param("containerIds") List<String> containerIds);
}