package com.kamalkavin96.backend.instabox.repository;

import com.kamalkavin96.backend.instabox.entity.InstaBoxSftpDetailsConfigEntity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

public interface InstaBoxSftpDetailsConfigRepository extends JpaRepository<InstaBoxSftpDetailsConfigEntity, Long> {
    @Transactional
    Long deleteByTokenId(String tokenId);

    Optional<InstaBoxSftpDetailsConfigEntity> findByToken(String token);

    Optional<InstaBoxSftpDetailsConfigEntity> findByTokenId(String tokenId);

    Optional<InstaBoxSftpDetailsConfigEntity> findByMachineId(String machineId);

    boolean existsByTokenId(String tokenId);

    boolean existsByMachineId(String machineId);

    Optional<InstaBoxSftpDetailsConfigEntity> findByMachineIdAndRevokedFalse(String machineId);

    List<InstaBoxSftpDetailsConfigEntity> findAllByMachineId(String machineId);

    boolean existsByMachineIdAndRevokedFalse(String machineId);
}
