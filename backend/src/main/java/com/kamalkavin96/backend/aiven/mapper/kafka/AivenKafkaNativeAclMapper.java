package com.kamalkavin96.backend.aiven.mapper.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.request.AivenKafkaNativeAclRequest;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaNativeAclResponse;

import com.kamalkavin96.backend.aiven.dto.client.kafka.request.AivenKafkaNativeAclCreateRequest;

import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaNativeAclDto;

import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class AivenKafkaNativeAclMapper {

    public AivenKafkaNativeAclCreateRequest toClientRequest(
            AivenKafkaNativeAclRequest request) {

        return new AivenKafkaNativeAclCreateRequest(

                request.principal(),

                request.host() == null
                        ? "*"
                        : request.host(),

                request.resourceType(),

                request.resourceName(),

                request.patternType(),

                request.operation(),

                request.permissionType());
    }

    public AivenKafkaNativeAclResponse toResponse(
            Long serviceId,
            AivenKafkaNativeAclDto acl,
            Instant fetchedAt) {

        return new AivenKafkaNativeAclResponse(

                serviceId,

                acl.id(),

                acl.principal(),

                acl.host(),

                acl.resourceType(),

                acl.resourceName(),

                acl.patternType(),

                acl.operation(),

                acl.permissionType(),

                fetchedAt);
    }
}