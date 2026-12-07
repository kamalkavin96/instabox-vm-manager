package com.kamalkavin96.backend.oracle.mapper;

import com.kamalkavin96.backend.oracle.entity.OracleBucketEntity;
import com.kamalkavin96.backend.oracle.dto.response.objectstorage.*;

import com.oracle.bmc.objectstorage.model.Bucket;
import com.oracle.bmc.objectstorage.model.ObjectSummary;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Date;

public final class OracleBucketMapper {

    private OracleBucketMapper() {
    }

    public static OracleBucketEntity toEntity(
            String tenancyId,
            String region,
            Bucket bucket) {

        OracleBucketEntity entity = new OracleBucketEntity();

        entity.setTenancyId(tenancyId);
        entity.setRegion(region);
        entity.setBucketId(bucket.getId());
        entity.setCompartmentId(bucket.getCompartmentId());
        entity.setNamespaceName(bucket.getNamespace());
        entity.setBucketName(bucket.getName());

        entity.setStorageTier(
                bucket.getStorageTier() == null
                        ? null
                        : bucket.getStorageTier().getValue()
        );

        entity.setPublicAccessType(
                bucket.getPublicAccessType() == null
                        ? null
                        : bucket.getPublicAccessType().getValue()
        );

        entity.setVersioning(
                bucket.getVersioning() == null
                        ? null
                        : bucket.getVersioning().getValue()
        );

        entity.setObjectEventsEnabled(
                bucket.getObjectEventsEnabled()
        );

        entity.setReplicationEnabled(
                bucket.getReplicationEnabled()
        );

        entity.setReadOnly(bucket.getIsReadOnly());

        entity.setApproximateCount(
                bucket.getApproximateCount()
        );

        entity.setApproximateSize(
                bucket.getApproximateSize()
        );

        entity.setKmsKeyId(bucket.getKmsKeyId());

        entity.setEtag(bucket.getEtag());

        entity.setMetadata(bucket.getMetadata());

        entity.setFreeformTags(bucket.getFreeformTags());

        entity.setDefinedTags(bucket.getDefinedTags());

        entity.setBucketCreatedAt(
                toDate(bucket.getTimeCreated())
        );

        entity.setSyncedAt(
                OffsetDateTime.now(ZoneOffset.UTC)
        );

        return entity;
    }


    public static OracleObjectResponse toObjectResponse(
            ObjectSummary object) {

        return new OracleObjectResponse(

                object.getName(),

                object.getSize(),

                object.getEtag(),

                object.getStorageTier() == null
                        ? null
                        : object.getStorageTier().getValue(),

                object.getArchivalState() == null
                        ? null
                        : object.getArchivalState().getValue(),

                toDate(object.getTimeCreated()),

                toDate(object.getTimeModified())
        );
    }


    public static OracleBucketResponse toResponse(
            OracleBucketEntity entity) {

        return new OracleBucketResponse(

                entity.getId(),

                entity.getTenancyId(),

                entity.getCompartmentId(),

                entity.getNamespaceName(),

                entity.getBucketName(),

                entity.getRegion(),

                entity.getBucketId(),

                entity.getStorageTier(),

                entity.getPublicAccessType(),

                entity.getVersioning(),

                entity.getObjectEventsEnabled(),

                entity.getReplicationEnabled(),

                entity.getReadOnly(),

                entity.getApproximateCount(),

                entity.getApproximateSize(),

                entity.getKmsKeyId(),

                entity.getMetadata(),

                entity.getFreeformTags(),

                entity.getDefinedTags(),

                entity.getBucketCreatedAt(),

                entity.getSyncedAt()
        );
    }


    private static OffsetDateTime toDate(Date date) {

        return date == null
                ? null
                : date.toInstant().atOffset(ZoneOffset.UTC);
    }
}