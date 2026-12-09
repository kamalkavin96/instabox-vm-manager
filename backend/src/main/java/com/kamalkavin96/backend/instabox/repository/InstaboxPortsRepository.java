package com.kamalkavin96.backend.instabox.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import com.kamalkavin96.backend.instabox.dto.response.port.InstaboxPortsResponseDto;
import com.kamalkavin96.backend.instabox.entity.InstaboxPortsEntity;

public interface InstaboxPortsRepository extends JpaRepository<InstaboxPortsEntity, Long> {

        List<InstaboxPortsEntity> findAllByMachineId(String machineId);

        @Query(value = """
                            SELECT
                                mp.port_id,
                                mp.port_name,
                                mp.port_number,
                                mp.machine_id,
                                im.name as machineName,
                                mp.url,
                                mp.protocol,
                                mp.created_at,
                                mp.access
                            FROM instabox_ports mp
                            JOIN instabox_machines im
                            ON im.machine_id = mp.machine_id;
                        """, nativeQuery = true)
        List<InstaboxPortsResponseDto> findAllMachinesPorts();

        @Modifying(clearAutomatically = true, flushAutomatically = true)
        @Transactional
        @Query("""
                        UPDATE InstaboxPortsEntity p
                        SET
                            p.portName = :#{#port.portName},
                            p.portNumber = :#{#port.portNumber},
                            p.url = :#{#port.url},
                            p.protocol = :#{#port.protocol},
                            p.createdAt = :#{#port.createdAt},
                            p.expiresAt = :#{#port.expiresAt},
                            p.access = :#{#port.access}
                        WHERE p.machineId = :#{#port.machineId}
                          AND p.portId = :#{#port.portId}
                        """)
        int updatePort(@Param("port") InstaboxPortsEntity port);

        @Modifying
        @Transactional
        @Query("""
                        DELETE FROM InstaboxPortsEntity p
                        WHERE p.machineId IN :machineIds
                        """)
        int deleteAllByMachineIds(
                        @Param("machineIds") List<String> machineIds);

        @Modifying
        @Transactional
        @Query("""
                        DELETE FROM InstaboxPortsEntity p
                        WHERE p.machineId = :machineId
                        AND p.portId = :portId
                        """)
        int deleteMachinePort(
                        @Param("machineId") String machineId,
                        @Param("portId") String portId);


}
