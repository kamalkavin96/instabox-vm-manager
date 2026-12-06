package com.kamalkavin96.backend.huggingface.mapper;

import java.time.OffsetDateTime;
import java.util.List;

import com.kamalkavin96.backend.huggingface.dto.response.space.HuggingFaceSpaceResponse;
import com.kamalkavin96.backend.huggingface.dto.response.space.HuggingFaceSpaceResponseDto;
import com.kamalkavin96.backend.huggingface.dto.response.space.HuggingFaceSpaceRuntimeResponseDto;
import com.kamalkavin96.backend.huggingface.entity.HuggingFaceSpaceEntity;

import java.util.Map;

public final class HuggingFaceSpaceMapper {

    private HuggingFaceSpaceMapper() {
    }

    public static HuggingFaceSpaceEntity toEntity(
            String accountId,
            HuggingFaceSpaceResponseDto space,
            HuggingFaceSpaceRuntimeResponseDto runtime,
            Map<String, Object> spaceDetails,
            Map<String, Object> runtimeDetails) {

        HuggingFaceSpaceEntity entity =
                new HuggingFaceSpaceEntity();

        entity.setAccountId(accountId);
        entity.setInternalId(space.internalId());
        entity.setSpaceId(space.spaceId());

        String spaceName = space.spaceId()
                .substring(space.spaceId().lastIndexOf('/') + 1);

        entity.setSpaceName(spaceName);
        entity.setAuthor(space.author());
        entity.setSha(space.sha());
        entity.setSdk(space.sdk());
        entity.setPrivateSpace(space.privateSpace());
        entity.setVisibility(space.visibility());
        entity.setDisabled(space.disabled());
        entity.setLikes(space.likes());
        entity.setTrendingScore(space.trendingScore());
        entity.setUsedStorage(space.usedStorage());
        entity.setHost(space.host());
        entity.setSubdomain(space.subdomain());

        entity.setTags(space.tags());
        entity.setModels(space.models());
        entity.setDatasets(space.datasets());

        entity.setSpaceCreatedAt(space.createdAt());
        entity.setSpaceUpdatedAt(space.lastModified());

        // Card information

        if (space.cardData() != null) {

            var card = space.cardData();

            entity.setTitle(card.title());
            entity.setEmoji(card.emoji());
            entity.setDescription(card.shortDescription());
            entity.setColorFrom(card.colorFrom());
            entity.setColorTo(card.colorTo());
            entity.setSdkVersion(card.sdkVersion());
            entity.setAppFile(card.appFile());
            entity.setAppPort(card.appPort());
            entity.setLicense(card.license());
            entity.setPinned(card.pinned());
        }

        // Runtime information

        if (runtime != null) {

            entity.setStage(runtime.stage());
            entity.setSleepTime(runtime.sleepTime());
            entity.setStorage(runtime.storage());

            if (runtime.hardware() != null) {

                entity.setCurrentHardware(
                        runtime.hardware().current());

                entity.setRequestedHardware(
                        runtime.hardware().requested());
            }

            if (runtime.replicas() != null) {

                entity.setCurrentReplicas(
                        runtime.replicas().current());

                entity.setRequestedReplicas(
                        runtime.replicas().requested());
            }
        }

        // Preserve complete JSON responses

        entity.setSpaceDetails(spaceDetails);
        entity.setRuntimeDetails(runtimeDetails);

        entity.setSyncedAt(OffsetDateTime.now());

        return entity;
    }

    public static HuggingFaceSpaceResponse toResponse(
            HuggingFaceSpaceEntity entity) {

        return new HuggingFaceSpaceResponse(

                entity.getId(),
                entity.getAccountId(),
                entity.getSpaceId(),
                entity.getSpaceName(),
                entity.getAuthor(),

                entity.getTitle(),
                entity.getEmoji(),
                entity.getDescription(),

                entity.getSdk(),
                entity.getSdkVersion(),

                entity.getPrivateSpace(),
                entity.getVisibility(),
                entity.getDisabled(),

                entity.getStage(),
                entity.getCurrentHardware(),
                entity.getRequestedHardware(),

                entity.getSleepTime(),
                entity.getStorage(),
                entity.getUsedStorage(),

                entity.getCurrentReplicas(),
                entity.getRequestedReplicas(),

                entity.getHost(),

                "https://huggingface.co/spaces/"
                        + entity.getSpaceId(),

                entity.getLikes(),
                entity.getTags(),

                entity.getSpaceCreatedAt(),
                entity.getSpaceUpdatedAt(),
                entity.getSyncedAt()
        );
    }

    public static List<HuggingFaceSpaceResponse> toResponseList(
            List<HuggingFaceSpaceEntity> entities) {

        return entities.stream()
                .map(HuggingFaceSpaceMapper::toResponse)
                .toList();
    }
}