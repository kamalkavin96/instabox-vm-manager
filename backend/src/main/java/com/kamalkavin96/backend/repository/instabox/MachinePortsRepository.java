package com.kamalkavin96.backend.repository.instabox;

import org.springframework.data.jpa.repository.JpaRepository;

import com.kamalkavin96.backend.entity.instabox.MachinePorts;

public interface MachinePortsRepository extends JpaRepository<MachinePorts, Long>{

    boolean existsByMachineIdAndPortId(String machineId, String portId);
    
}
