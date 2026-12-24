package com.kamalkavin96.backend.huggingface.repository;

import com.kamalkavin96.backend.huggingface.entity.HuggingFaceSpaceEntity;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface HuggingFaceSpaceRepository extends JpaRepository<HuggingFaceSpaceEntity, Long> {
    List<HuggingFaceSpaceEntity> findByAccountId(String accountId);

    Optional<HuggingFaceSpaceEntity> findByAccountIdAndSpaceId(String accountId, String spaceId);

    List<HuggingFaceSpaceEntity> findByAccountIdAndStage(String accountId, String stage);

    long countByAccountId(String accountId);

    long deleteByAccountId(String accountId);

    @org.springframework.transaction.annotation.Transactional
    long deleteByAccountIdAndSpaceId(String accountId, String spaceId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = "UPDATE huggingface_spaces SET manager_alias = :alias, manager_description = :description " +
            "WHERE account_id = :accountId AND space_id = :resourceId", nativeQuery = true)
    int updateManagerInfo(@Param("accountId") String accountId, @Param("resourceId") String resourceId,
                          @Param("alias") String alias, @Param("description") String description);

    List<HuggingFaceSpaceEntity> findByAccountIdAndInternalId(String accountId, String internalId);
}
