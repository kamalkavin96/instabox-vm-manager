package com.kamalkavin96.backend.repository.docker;

import com.kamalkavin96.backend.entity.docker.InstaBoxDockerContainerEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InstaBoxDockerContainerRepository
        extends JpaRepository<InstaBoxDockerContainerEntity, Long> {

    List<InstaBoxDockerContainerEntity> findAllByMachineId(String machineId);

    List<InstaBoxDockerContainerEntity> findAllByMachineIdAndState(String machineId, String state);

    List<InstaBoxDockerContainerEntity> findAllByState(String state);

    Optional<InstaBoxDockerContainerEntity> findByMachineIdAndContainerId(
            String machineId, String containerId);

    boolean existsByMachineIdAndContainerId(String machineId, String containerId);

    void deleteAllByMachineId(String machineId);

    void deleteAllByMachineIdAndContainerIdIn(String machineId, List<String> containerIds);
}