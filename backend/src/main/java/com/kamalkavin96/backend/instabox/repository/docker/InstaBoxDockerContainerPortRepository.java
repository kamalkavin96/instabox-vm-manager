package com.kamalkavin96.backend.instabox.repository.docker;

import com.kamalkavin96.backend.instabox.entity.docker.InstaBoxDockerContainerPortEntity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface InstaBoxDockerContainerPortRepository extends JpaRepository<InstaBoxDockerContainerPortEntity, Long> {
    List<InstaBoxDockerContainerPortEntity> findAllByMachineId(String machineId);

    List<InstaBoxDockerContainerPortEntity> findAllByMachineIdAndContainerId(String machineId, String containerId);

    List<InstaBoxDockerContainerPortEntity> findAllByMachineIdAndContainerIdIn(
            String machineId,
            List<String> containerIds
    );

    List<InstaBoxDockerContainerPortEntity> findAllByPublicPort(Integer publicPort);

    @Modifying
    @Transactional
    @Query(
            """
            DELETE FROM InstaBoxDockerContainerPortEntity e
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
            DELETE FROM InstaBoxDockerContainerPortEntity e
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
            DELETE FROM InstaBoxDockerContainerPortEntity e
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
