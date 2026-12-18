package com.kamalkavin96.backend.instabox.repository.docker;

import com.kamalkavin96.backend.instabox.entity.docker.InstaBoxDockerContainerNetworkEntity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

public interface InstaBoxDockerContainerNetworkRepository
        extends JpaRepository<InstaBoxDockerContainerNetworkEntity, Long> {
    List<InstaBoxDockerContainerNetworkEntity> findAllByMachineId(String machineId);

    List<InstaBoxDockerContainerNetworkEntity> findAllByMachineIdAndContainerId(String machineId, String containerId);

    List<InstaBoxDockerContainerNetworkEntity> findAllByMachineIdAndContainerIdIn(
            String machineId,
            List<String> containerIds
    );

    List<InstaBoxDockerContainerNetworkEntity> findAllByMachineIdAndNetworkId(String machineId, String networkId);

    @Modifying
    @Transactional
    @Query(
            """
            DELETE FROM InstaBoxDockerContainerNetworkEntity e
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
            DELETE FROM InstaBoxDockerContainerNetworkEntity e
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
            DELETE FROM InstaBoxDockerContainerNetworkEntity e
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
