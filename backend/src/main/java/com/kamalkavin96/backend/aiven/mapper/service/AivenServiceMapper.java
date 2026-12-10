package com.kamalkavin96.backend.aiven.mapper.service;

import com.kamalkavin96.backend.aiven.dto.client.service.response.AivenServiceDto;

import com.kamalkavin96.backend.aiven.entity.project.AivenProjectEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceAccessEntity;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

import tools.jackson.databind.ObjectMapper;

import java.time.Instant;

@Component
@RequiredArgsConstructor
public class AivenServiceMapper {

    private final ObjectMapper objectMapper;

    /**
     * Update locally stored service information.
     */
    public void updateService(

            AivenServiceDto source,

            AivenServiceEntity target,

            AivenProjectEntity project,

            Instant syncedAt,

            boolean fullDetails) {

        target.setProject(project);

        target.setServiceName(source.serviceName());

        target.setServiceType(source.serviceType());

        if (source.serviceVersion() != null) {
            target.setServiceVersion(source.serviceVersion());
        }

        if (source.plan() != null) {
            target.setPlan(source.plan());
        }

        if (source.cloudName() != null) {
            target.setCloudName(source.cloudName());
        }

        if (source.cloudDescription() != null) {
            target.setCloudDescription(source.cloudDescription());
        }

        if (source.state() != null) {
            target.setState(source.state());
        }

        if (source.nodeCount() != null) {
            target.setNodeCount(source.nodeCount());
        }

        if (source.nodeCpuCount() != null) {
            target.setNodeCpuCount(source.nodeCpuCount());
        }

        if (source.nodeMemoryMb() != null) {
            target.setNodeMemoryMb(source.nodeMemoryMb());
        }

        if (source.diskSpaceMb() != null) {
            target.setDiskSpaceMb(source.diskSpaceMb());
        }

        if (source.terminationProtection() != null) {
            target.setTerminationProtection(
                    source.terminationProtection());
        }

        if (fullDetails || source.projectVpcId() != null) {
            target.setProjectVpcId(source.projectVpcId());
        }

        if (source.maintenance() != null) {

            target.setMaintenance(
                    objectMapper.valueToTree(
                            source.maintenance()));
        }

        if (source.tags() != null) {

            target.setTags(
                    objectMapper.valueToTree(
                            source.tags()));
        }

        if (source.createTime() != null) {
            target.setServiceCreatedAt(source.createTime());
        }

        if (source.updateTime() != null) {
            target.setServiceUpdatedAt(source.updateTime());
        }

        target.setSyncedAt(syncedAt);

        if (fullDetails) {

            target.setDetailsFetched(true);

            target.setDetailsSyncedAt(syncedAt);
        }
    }

    /**
     * Update credential access information.
     */
    public void updateAccess(

            AivenServiceAccessEntity target,

            Instant syncedAt) {

        target.setAccessible(true);

        target.setLastSeenAt(syncedAt);

        target.setSyncedAt(syncedAt);
    }
}