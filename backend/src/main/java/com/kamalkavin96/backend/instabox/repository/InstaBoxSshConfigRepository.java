package com.kamalkavin96.backend.instabox.repository;

import com.kamalkavin96.backend.instabox.entity.InstaBoxSshConfigEntity;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface InstaBoxSshConfigRepository extends JpaRepository<InstaBoxSshConfigEntity, Long> {
    Optional<InstaBoxSshConfigEntity> findByMachineId(String machineId);

    List<InstaBoxSshConfigEntity> findAllByMachineIdIn(Collection<String> machineIds);
}
