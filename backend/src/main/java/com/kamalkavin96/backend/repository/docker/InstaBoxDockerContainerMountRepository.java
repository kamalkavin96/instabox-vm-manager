package com.kamalkavin96.backend.repository.docker;

import com.kamalkavin96.backend.entity.docker.InstaBoxDockerContainerMountEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InstaBoxDockerContainerMountRepository
        extends JpaRepository<InstaBoxDockerContainerMountEntity, Long> {

    List<InstaBoxDockerContainerMountEntity> findAllByMachineId(String machineId);

    List<InstaBoxDockerContainerMountEntity> findAllByMachineIdAndContainerId(
            String machineId, String containerId);

    List<InstaBoxDockerContainerMountEntity> findAllByMachineIdAndContainerIdIn(
            String machineId, List<String> containerIds);

    List<InstaBoxDockerContainerMountEntity> findAllByMachineIdAndVolumeName(
            String machineId, String volumeName);

    void deleteAllByMachineIdAndContainerId(String machineId, String containerId);

    void deleteAllByMachineId(String machineId);
}