package com.kamalkavin96.backend.repository.docker;

import com.kamalkavin96.backend.entity.docker.InstaBoxDockerContainerNetworkEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InstaBoxDockerContainerNetworkRepository
        extends JpaRepository<InstaBoxDockerContainerNetworkEntity, Long> {

    List<InstaBoxDockerContainerNetworkEntity> findAllByMachineId(String machineId);

    List<InstaBoxDockerContainerNetworkEntity> findAllByMachineIdAndContainerId(
            String machineId, String containerId);

    List<InstaBoxDockerContainerNetworkEntity> findAllByMachineIdAndContainerIdIn(
            String machineId, List<String> containerIds);

    List<InstaBoxDockerContainerNetworkEntity> findAllByMachineIdAndNetworkId(
            String machineId, String networkId);

    void deleteAllByMachineIdAndContainerId(String machineId, String containerId);

    void deleteAllByMachineId(String machineId);
}