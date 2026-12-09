package com.kamalkavin96.backend.instabox.repository.docker;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.instabox.entity.docker.InstaBoxDockerNetworkEntity;

public interface InstaBoxDockerNetworkRepository
        extends JpaRepository<InstaBoxDockerNetworkEntity, Long> {

    List<InstaBoxDockerNetworkEntity> findAllByMachineId(
            String machineId);

    List<InstaBoxDockerNetworkEntity> findAllByNetworkName(
            String networkName);

    List<InstaBoxDockerNetworkEntity> findAllByMachineIdAndNetworkIdIn(
            String machineId, List<String> networkIds);

    Optional<InstaBoxDockerNetworkEntity> findByMachineIdAndNetworkId(
            String machineId, String networkId);

    boolean existsByMachineIdAndNetworkId(
            String machineId, String networkId);

    @Modifying
    @Transactional
    @Query("""
            DELETE FROM InstaBoxDockerNetworkEntity e
            WHERE e.machineId = :machineId
            """)
    void deleteAllByMachineId(
            @Param("machineId") String machineId);

    @Modifying
    @Transactional
    @Query("""
            DELETE FROM InstaBoxDockerNetworkEntity e
            WHERE e.machineId = :machineId
            AND e.networkId IN :networkIds
            """)
    void deleteAllByMachineIdAndNetworkIdIn(
            @Param("machineId") String machineId,
            @Param("networkIds") List<String> networkIds);
}