package com.kamalkavin96.backend.repository.docker;

import com.kamalkavin96.backend.entity.docker.InstaBoxDockerNetworkEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InstaBoxDockerNetworkRepository
        extends JpaRepository<InstaBoxDockerNetworkEntity, Long> {

    List<InstaBoxDockerNetworkEntity> findAllByMachineId(String machineId);

    Optional<InstaBoxDockerNetworkEntity> findByMachineIdAndNetworkId(
            String machineId, String networkId);

    boolean existsByMachineIdAndNetworkId(String machineId, String networkId);

    void deleteAllByMachineId(String machineId);

    void deleteAllByMachineIdAndNetworkIdIn(String machineId, List<String> networkIds);
}