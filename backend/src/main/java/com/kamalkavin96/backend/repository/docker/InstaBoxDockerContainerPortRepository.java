package com.kamalkavin96.backend.repository.docker;

import com.kamalkavin96.backend.entity.docker.InstaBoxDockerContainerPortEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InstaBoxDockerContainerPortRepository
        extends JpaRepository<InstaBoxDockerContainerPortEntity, Long> {

    List<InstaBoxDockerContainerPortEntity> findAllByMachineId(String machineId);

    List<InstaBoxDockerContainerPortEntity> findAllByMachineIdAndContainerId(
            String machineId, String containerId);

    List<InstaBoxDockerContainerPortEntity> findAllByMachineIdAndContainerIdIn(
            String machineId, List<String> containerIds);

    List<InstaBoxDockerContainerPortEntity> findAllByPublicPort(Integer publicPort);

    void deleteAllByMachineIdAndContainerId(String machineId, String containerId);

    void deleteAllByMachineId(String machineId);
}