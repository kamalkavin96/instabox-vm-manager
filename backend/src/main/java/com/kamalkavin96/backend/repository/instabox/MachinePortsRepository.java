package com.kamalkavin96.backend.repository.instabox;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.kamalkavin96.backend.dto.instabox.MachinesPortsDto;
import com.kamalkavin96.backend.entity.instabox.MachinePorts;

public interface MachinePortsRepository extends JpaRepository<MachinePorts, Long> {

    boolean existsByMachineIdAndPortId(String machineId, String portId);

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
                FROM machine_ports mp
                JOIN instabox_machines im
                ON im.machine_id = mp.machine_id;
            """, nativeQuery = true)
    List<MachinesPortsDto> findAllMachinesPorts();

    List<MachinePorts> findAllByMachineId(String machineId);

}
