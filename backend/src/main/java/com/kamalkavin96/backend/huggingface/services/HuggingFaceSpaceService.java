package com.kamalkavin96.backend.huggingface.services;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.huggingface.client.HuggingFaceSpaceApiClient;
import com.kamalkavin96.backend.huggingface.dto.response.space.HuggingFaceSpaceResponse;
import com.kamalkavin96.backend.huggingface.dto.response.space.HuggingFaceSpaceResponseDto;
import com.kamalkavin96.backend.huggingface.dto.response.space.HuggingFaceSpaceRuntimeResponseDto;
import com.kamalkavin96.backend.huggingface.entity.HuggingFaceAccountEntity;
import com.kamalkavin96.backend.huggingface.entity.HuggingFaceSpaceEntity;
import com.kamalkavin96.backend.huggingface.mapper.HuggingFaceSpaceMapper;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceAccountRepository;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceSpaceRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.Map;
import java.util.Set;

import tools.jackson.core.type.TypeReference;

@Service
@Slf4j
@RequiredArgsConstructor
public class HuggingFaceSpaceService {

        private final HuggingFaceSpaceApiClient huggingFaceSpaceApiClient;

        private final HuggingFaceAccountRepository huggingFaceAccountRepository;

        private final HuggingFaceSpaceRepository huggingFaceSpaceRepository;

        private final ObjectMapper objectMapper;

        // Get registered account

        private HuggingFaceAccountEntity getAccount(
                        String accountId) {

                return huggingFaceAccountRepository
                                .findByAccountId(accountId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Hugging Face account not found"));
        }

        // Synchronize all Spaces belonging to an account

        // public List<HuggingFaceSpaceResponse> syncSpaces(
        // String accountId) {

        // HuggingFaceAccountEntity account = getAccount(accountId);

        // List<HuggingFaceSpaceResponseDto> spaces =
        // huggingFaceSpaceApiClient.getSpaces(
        // account.getApiKey(),
        // account.getName());

        // if (spaces == null) {

        // throw new ResponseStatusException(
        // HttpStatus.BAD_GATEWAY,
        // "Invalid Space list response from Hugging Face");
        // }

        // List<HuggingFaceSpaceEntity> entities = new ArrayList<>();

        // for (HuggingFaceSpaceResponseDto space : spaces) {

        // String[] parts = space.spaceId().split("/", 2);

        // if (parts.length != 2) {
        // throw new ResponseStatusException(
        // HttpStatus.BAD_GATEWAY,
        // "Invalid Space identifier");
        // }

        // HuggingFaceSpaceEntity entity = fetchSpaceEntity(
        // account,
        // parts[0],
        // parts[1]);

        // entities.add(entity);
        // }

        // // Save only after fetching upstream details

        // List<HuggingFaceSpaceEntity> savedEntities =
        // huggingFaceSpaceRepository.saveAll(entities);

        // log.info("Synchronized {} Spaces for account {}",
        // savedEntities.size(),
        // accountId);

        // return HuggingFaceSpaceMapper
        // .toResponseList(savedEntities);
        // }

        @Transactional
        public List<HuggingFaceSpaceResponse> syncSpaces(String accountId) {

                HuggingFaceAccountEntity account = getAccount(accountId);

                List<HuggingFaceSpaceResponseDto> spaces = huggingFaceSpaceApiClient.getSpaces(
                                account.getApiKey(),
                                account.getName());

                if (spaces == null) {
                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Invalid Space list response from Hugging Face");
                }

                List<HuggingFaceSpaceEntity> entities = new ArrayList<>();

                Set<String> upstreamSpaceIds = new HashSet<>();

                // 1. Fetch upstream Space details

                for (HuggingFaceSpaceResponseDto space : spaces) {

                        String spaceId = space.spaceId();

                        if (spaceId == null || spaceId.isBlank()) {
                                throw new ResponseStatusException(
                                                HttpStatus.BAD_GATEWAY,
                                                "Invalid Space identifier");
                        }

                        String[] parts = spaceId.split("/", 2);

                        if (parts.length != 2
                                        || parts[0].isBlank()
                                        || parts[1].isBlank()) {

                                throw new ResponseStatusException(
                                                HttpStatus.BAD_GATEWAY,
                                                "Invalid Space identifier");
                        }

                        HuggingFaceSpaceEntity entity = fetchSpaceEntity(
                                        account,
                                        parts[0],
                                        parts[1]);

                        entities.add(entity);

                        upstreamSpaceIds.add(spaceId);
                }

                // 2. Fetch existing database Spaces

                List<HuggingFaceSpaceEntity> existingEntities = huggingFaceSpaceRepository.findByAccountId(accountId);

                // 3. Identify Spaces that no longer exist upstream

                List<HuggingFaceSpaceEntity> staleEntities = existingEntities
                                .stream()
                                .filter(entity -> !upstreamSpaceIds.contains(entity.getSpaceId()))
                                .toList();

                // 4. Delete stale Spaces

                if (!staleEntities.isEmpty()) {

                        huggingFaceSpaceRepository.deleteAll(staleEntities);

                        log.info(
                                        "Deleted {} stale Spaces for account {}",
                                        staleEntities.size(),
                                        accountId);
                }

                // 5. Insert or update active Spaces

                List<HuggingFaceSpaceEntity> savedEntities = huggingFaceSpaceRepository.saveAll(entities);

                log.info(
                                "Space synchronization completed: accountId={}, "
                                                + "upstream={}, existing={}, saved={}, deleted={}",
                                accountId,
                                spaces.size(),
                                existingEntities.size(),
                                savedEntities.size(),
                                staleEntities.size());

                return HuggingFaceSpaceMapper.toResponseList(savedEntities);
        }

        // Synchronize particular Space

        public HuggingFaceSpaceResponse syncSpace(
                        String accountId,
                        String owner,
                        String spaceName) {

                HuggingFaceAccountEntity account = getAccount(accountId);

                HuggingFaceSpaceEntity entity = fetchSpaceEntity(
                                account,
                                owner,
                                spaceName);

                return HuggingFaceSpaceMapper.toResponse(
                                huggingFaceSpaceRepository.save(entity));
        }

        // Fetch Space details and runtime

        private HuggingFaceSpaceEntity fetchSpaceEntity(
                        HuggingFaceAccountEntity account,
                        String owner,
                        String spaceName) {

                // Restrict synchronization to the registered account

                if (!account.getName().equalsIgnoreCase(owner)) {

                        throw new ResponseStatusException(
                                        HttpStatus.FORBIDDEN,
                                        "Space does not belong to the registered account");
                }

                String apiKey = account.getApiKey();

                JsonNode spaceDetails = huggingFaceSpaceApiClient.getSpaceDetails(
                                apiKey,
                                owner,
                                spaceName);

                if (spaceDetails == null || spaceDetails.isNull()) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Invalid Space details response");
                }

                HuggingFaceSpaceResponseDto space = objectMapper.treeToValue(
                                spaceDetails,
                                HuggingFaceSpaceResponseDto.class);

                if (space.spaceId() == null
                                || space.spaceId().isBlank()) {

                        throw new ResponseStatusException(
                                        HttpStatus.BAD_GATEWAY,
                                        "Space identifier is missing");
                }

                JsonNode runtimeDetails = null;

                HuggingFaceSpaceRuntimeResponseDto runtime = space.runtime();

                // Static Spaces may not have a managed runtime

                if (!"static".equalsIgnoreCase(space.sdk())) {

                        runtimeDetails = huggingFaceSpaceApiClient.getSpaceRuntimeDetails(
                                        apiKey,
                                        owner,
                                        spaceName);

                        if (runtimeDetails != null
                                        && !runtimeDetails.isNull()) {

                                runtime = objectMapper.treeToValue(
                                                runtimeDetails,
                                                HuggingFaceSpaceRuntimeResponseDto.class);
                        }
                }

                HuggingFaceSpaceEntity entity = HuggingFaceSpaceMapper.toEntity(
                                account.getAccountId(),
                                space,
                                runtime,
                                toMap(spaceDetails),
                                toMap(runtimeDetails));

                // Check if exists, then update or insert

                huggingFaceSpaceRepository
                                .findByAccountIdAndSpaceId(
                                                account.getAccountId(),
                                                entity.getSpaceId())
                                .ifPresent(existing -> entity.setId(existing.getId()));

                return entity;
        }

        // Get all Spaces from PostgreSQL

        @Transactional(readOnly = true)
        public List<HuggingFaceSpaceResponse> getAllSpaces() {

                return HuggingFaceSpaceMapper.toResponseList(
                                huggingFaceSpaceRepository.findAll());
        }

        // Get Spaces belonging to an account

        @Transactional(readOnly = true)
        public List<HuggingFaceSpaceResponse> getSpacesByAccountId(
                        String accountId) {

                return HuggingFaceSpaceMapper.toResponseList(
                                huggingFaceSpaceRepository
                                                .findByAccountId(accountId));
        }

        // Get particular Space entity

        private HuggingFaceSpaceEntity getSpaceEntity(
                        String accountId,
                        String owner,
                        String spaceName) {

                String spaceId = owner + "/" + spaceName;

                return huggingFaceSpaceRepository
                                .findByAccountIdAndSpaceId(accountId, spaceId)
                                .orElseThrow(() -> new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Hugging Face Space not found: " + spaceId));
        }

        // Get particular Space

        @Transactional(readOnly = true)
        public HuggingFaceSpaceResponse getSpace(
                        String accountId,
                        String owner,
                        String spaceName) {

                return HuggingFaceSpaceMapper.toResponse(
                                getSpaceEntity(accountId, owner, spaceName));
        }

        // Get complete Space details

        @Transactional(readOnly = true)
        public Map<String, Object> getSpaceDetails(
                        String accountId,
                        String owner,
                        String spaceName) {

                return getSpaceEntity(
                                accountId,
                                owner,
                                spaceName).getSpaceDetails();
        }

        @Transactional(readOnly = true)
        public Map<String, Object> getSpaceRuntime(
                        String accountId,
                        String owner,
                        String spaceName) {

                return getSpaceEntity(
                                accountId,
                                owner,
                                spaceName).getRuntimeDetails();
        }

        // Helper Methods

        private Map<String, Object> toMap(JsonNode jsonNode) {

                if (jsonNode == null || jsonNode.isNull()) {
                        return null;
                }

                return objectMapper.convertValue(
                                jsonNode,
                                new TypeReference<Map<String, Object>>() {
                                });
        }
}