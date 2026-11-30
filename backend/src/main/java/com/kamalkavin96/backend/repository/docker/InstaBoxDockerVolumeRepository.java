package com.kamalkavin96.backend.repository.docker;

import com.kamalkavin96.backend.entity.docker.InstaBoxDockerVolumeEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InstaBoxDockerVolumeRepository
        extends JpaRepository<InstaBoxDockerVolumeEntity, Long> {

    List<InstaBoxDockerVolumeEntity> findAllByMachineId(String machineId);

    Optional<InstaBoxDockerVolumeEntity> findByMachineIdAndVolumeName(
            String machineId, String volumeName);

    boolean existsByMachineIdAndVolumeName(String machineId, String volumeName);

    void deleteAllByMachineId(String machineId);

    void deleteAllByMachineIdAndVolumeNameIn(String machineId, List<String> volumeNames);
}