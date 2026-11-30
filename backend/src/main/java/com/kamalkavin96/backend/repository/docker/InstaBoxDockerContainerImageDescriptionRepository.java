package com.kamalkavin96.backend.repository.docker;

import com.kamalkavin96.backend.entity.docker.InstaBoxDockerContainerImageDescriptionEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InstaBoxDockerContainerImageDescriptionRepository
        extends JpaRepository<InstaBoxDockerContainerImageDescriptionEntity, Long> {

    List<InstaBoxDockerContainerImageDescriptionEntity> findAllByMachineId(String machineId);

    List<InstaBoxDockerContainerImageDescriptionEntity> findAllByMachineIdAndContainerIdIn(
            String machineId, List<String> containerIds);

    Optional<InstaBoxDockerContainerImageDescriptionEntity> findByMachineIdAndContainerId(
            String machineId, String containerId);

    void deleteAllByMachineIdAndContainerId(String machineId, String containerId);

    void deleteAllByMachineId(String machineId);
}