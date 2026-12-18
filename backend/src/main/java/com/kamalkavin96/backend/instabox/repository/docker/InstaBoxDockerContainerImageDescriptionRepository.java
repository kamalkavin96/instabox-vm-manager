package com.kamalkavin96.backend.instabox.repository.docker;

import com.kamalkavin96.backend.instabox.entity.docker.InstaBoxDockerContainerImageDescriptionEntity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface InstaBoxDockerContainerImageDescriptionRepository
        extends JpaRepository<InstaBoxDockerContainerImageDescriptionEntity, Long> {
    List<InstaBoxDockerContainerImageDescriptionEntity> findAllByMachineId(String machineId);

    List<InstaBoxDockerContainerImageDescriptionEntity> findAllByMachineIdAndContainerIdIn(
            String machineId,
            List<String> containerIds
    );

    Optional<InstaBoxDockerContainerImageDescriptionEntity> findByMachineIdAndContainerId(
            String machineId,
            String containerId
    );

    @Modifying
    @Transactional
    @Query(
            """
            DELETE FROM InstaBoxDockerContainerImageDescriptionEntity e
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
            DELETE FROM InstaBoxDockerContainerImageDescriptionEntity e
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
            DELETE FROM InstaBoxDockerContainerImageDescriptionEntity e
            WHERE e.machineId = :machineId
            AND e.containerId IN :containerIds
            """)
    void deleteByContainerIds(
            @Param("machineId")
            String machineId,
            @Param("containerIds")
            List<String> containerIds
    );
}
