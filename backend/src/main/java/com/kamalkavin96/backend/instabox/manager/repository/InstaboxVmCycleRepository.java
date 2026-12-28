package com.kamalkavin96.backend.instabox.manager.repository;

import com.kamalkavin96.backend.instabox.manager.entity.InstaboxVmCycleEntity;
import com.kamalkavin96.backend.instabox.manager.service.CyclePolicy.Phase;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface InstaboxVmCycleRepository extends JpaRepository<InstaboxVmCycleEntity, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from InstaboxVmCycleEntity c where c.machineId = :id")
    Optional<InstaboxVmCycleEntity> lock(@Param("id") String id);

    @Modifying
    @Query(value = """
        insert into instabox_vm_cycles(machine_id,version,enabled,phase,completed_cycles,confirmed_suspensions,confirmed_resumes,read_failures,updated_at,message)
        select m.machine_id,0,false,'IDLE',0,0,0,0,now(),'Automation is disabled.'
        from instabox_machines m where not exists(select 1 from instabox_vm_cycles c where c.machine_id=m.machine_id) on conflict (machine_id) do nothing
        """, nativeQuery = true)
    int seedInventory();

    @Modifying
    @Query(value = """
        update instabox_vm_cycles c set enabled=false, next_check_at=null, version=version+1,
            updated_at=now(), message='Machine removed from inventory; automation disabled.'
        where enabled=true and not exists(select 1 from instabox_machines m where m.machine_id=c.machine_id)
        """, nativeQuery = true)
    int disableRemoved();

    @Query("""
        select c from InstaboxVmCycleEntity c where c.enabled=true and c.nextCheckAt is not null
        and c.nextCheckAt <= :now
        and exists(select m from InstaboxMachineEntity m where m.machineId=c.machineId)
        order by case when c.phase = :resumePhase then 0 else 1 end,c.nextCheckAt asc,c.machineId
        """)
    List<InstaboxVmCycleEntity> due(@Param("now") Instant now, @Param("resumePhase") Phase resumePhase, Pageable page);

    @Query("select min(c.nextCheckAt) from InstaboxVmCycleEntity c where c.enabled = true and c.nextCheckAt is not null and exists (select m from InstaboxMachineEntity m where m.machineId = c.machineId)")
    Instant nextDue();

    @Modifying
    @Query(value = """
        update instabox_vm_cycles set next_check_at=now(),version=version+1,updated_at=now()
        where enabled=true and phase <> 'REVIEW'
        """, nativeQuery = true)
    void rescheduleEnabled();

    @Query("select c from InstaboxVmCycleEntity c where exists (select m from InstaboxMachineEntity m where m.machineId = c.machineId) order by c.machineId")
    List<InstaboxVmCycleEntity> inventory();
}
