package com.kamalkavin96.backend.repository.docker;

import com.kamalkavin96.backend.entity.docker.InstaBoxDockerImageEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InstaBoxDockerImageRepository
        extends JpaRepository<InstaBoxDockerImageEntity, Long> {

    List<InstaBoxDockerImageEntity> findAllByMachineId(String machineId);

    Optional<InstaBoxDockerImageEntity> findByMachineIdAndImageId(String machineId, String imageId);

    boolean existsByMachineIdAndImageId(String machineId, String imageId);

    void deleteAllByMachineId(String machineId);

    void deleteAllByMachineIdAndImageIdIn(String machineId, List<String> imageIds);
}