package com.kamalkavin96.backend.instabox.repository.docker;

import com.kamalkavin96.backend.instabox.entity.docker.InstaBoxDockerContainerMountEntity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface InstaBoxDockerContainerMountRepository
        extends JpaRepository<InstaBoxDockerContainerMountEntity, Long> {
    List<InstaBoxDockerContainerMountEntity> findAllByMachineId(String machineId);

    List<InstaBoxDockerContainerMountEntity> findAllByMachineIdAndContainerId(String machineId, String containerId);

    List<InstaBoxDockerContainerMountEntity> findAllByMachineIdAndContainerIdIn(
            String machineId,
            List<String> containerIds
    );

    List<InstaBoxDockerContainerMountEntity> findAllByMachineIdAndVolumeName(String machineId, String volumeName);

    @Modifying
    @Transactional
    @Query(
            """
            DELETE FROM InstaBoxDockerContainerMountEntity e
            WHERE e.machineId = :machineId
            AND e.containerId = :containerId
            """)
    void deleteAllByMachineIdAndContainerId(
            @Param("machineId")
            String machineId,
            @Param("containerId")
            String containerId
    );

    @Modifying
    @Transactional
    @Query(
            """
            DELETE FROM InstaBoxDockerContainerMountEntity e
            WHERE e.machineId = :machineId
            """)
    void deleteAllByMachineId(
            @Param("machineId")
            String machineId
    );

    @Modifying
    @Transactional
    @Query(
            """
            DELETE FROM InstaBoxDockerContainerMountEntity e
            WHERE e.machineId = :machineId
            AND e.containerId IN :containerIds
            """)
    void deleteAllByMachineIdAndContainerIdIn(
            @Param("machineId")
            String machineId,
            @Param("containerIds")
            List<String> containerIds
    );
}
