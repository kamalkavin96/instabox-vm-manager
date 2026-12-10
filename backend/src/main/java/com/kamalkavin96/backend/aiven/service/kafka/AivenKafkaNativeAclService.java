package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.client.kafka.AivenKafkaNativeAclApiClient;

import com.kamalkavin96.backend.aiven.dto.api.kafka.request.AivenKafkaNativeAclRequest;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaNativeAclResponse;

import com.kamalkavin96.backend.aiven.mapper.kafka.AivenKafkaNativeAclMapper;

import com.kamalkavin96.backend.aiven.policy.AivenKafkaNativeAclPolicy;

import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialPersistenceService;

import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialService;

import com.kamalkavin96.backend.aiven.service.service.AivenServicePersistenceService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class AivenKafkaNativeAclService {

    private final AivenKafkaNativeAclApiClient apiClient;

    private final AivenKafkaNativeAclMapper mapper;

    private final AivenKafkaNativeAclPolicy policy;

    private final AivenServicePersistenceService servicePersistenceService;

    private final AivenCredentialPersistenceService credentialPersistenceService;

    private final AivenCredentialService credentialService;

    /**
     * Retrieve all native Kafka ACLs.
     */
    public List<AivenKafkaNativeAclResponse> getAcls(
            Long credentialId,
            Long serviceId) {

        OperationContext context = prepareOperation(

                credentialId,

                serviceId);

        var acls = apiClient.getAcls(

                context.apiToken(),

                context.projectId(),

                context.serviceName());

        Instant fetchedAt = Instant.now();

        return acls.stream()

                .map(acl -> mapper.toResponse(

                        serviceId,

                        acl,

                        fetchedAt))

                .toList();
    }

    /**
     * Retrieve a specific native Kafka ACL.
     */
    public AivenKafkaNativeAclResponse getAcl(
            Long credentialId,
            Long serviceId,
            String aclId) {

        validateAclId(aclId);

        OperationContext context = prepareOperation(

                credentialId,

                serviceId);

        var acl = apiClient.getAcl(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                aclId);

        return mapper.toResponse(

                serviceId,

                acl,

                Instant.now());
    }

    /**
     * Create a native Kafka ACL.
     */
    public AivenKafkaNativeAclResponse createAcl(
            Long credentialId,
            Long serviceId,
            AivenKafkaNativeAclRequest request) {

        policy.requireMutationEnabled();

        var clientRequest = mapper.toClientRequest(request);

        policy.validateCreate(clientRequest);

        OperationContext context = prepareOperation(

                credentialId,

                serviceId);

        var acl = apiClient.createAcl(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                clientRequest);

        log.info(

                "Created native Kafka ACL {} for service {}",

                acl.id(),

                serviceId);

        return mapper.toResponse(

                serviceId,

                acl,

                Instant.now());
    }

    /**
     * Delete a specific native Kafka ACL.
     */
    public void deleteAcl(
            Long credentialId,
            Long serviceId,
            String aclId) {

        policy.requireMutationEnabled();

        validateAclId(aclId);

        OperationContext context = prepareOperation(

                credentialId,

                serviceId);

        // Retrieve the existing ACL before deleting it.
        var existingAcl = apiClient.getAcl(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                aclId);

        policy.validateDelete(existingAcl);

        apiClient.deleteAcl(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                aclId);

        log.info(

                "Deleted native Kafka ACL {} for service {}",

                aclId,

                serviceId);
    }

    /**
     * Validate provider ACL identifier.
     */
    private void validateAclId(String aclId) {

        if (aclId == null

                || !aclId.matches("[A-Za-z0-9_-]{1,256}")) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_REQUEST,

                    "Invalid native Kafka ACL ID");
        }
    }

    /**
     * Validate credential and Kafka service access.
     */
    private OperationContext prepareOperation(
            Long credentialId,
            Long serviceId) {

        var service = servicePersistenceService.findById(
                serviceId);

        if (!"kafka".equals(service.getServiceType())) {

            throw new ResponseStatusException(

                    HttpStatus.BAD_REQUEST,

                    "The selected service is not Kafka");
        }

        if (!servicePersistenceService.hasAccess(

                credentialId,

                serviceId)) {

            throw new ResponseStatusException(

                    HttpStatus.FORBIDDEN,

                    "Synchronize service access before managing native Kafka ACLs");
        }

        var credential = credentialPersistenceService.findById(
                credentialId);

        return new OperationContext(

                credentialService.getApiToken(credential),

                service.getProject().getProjectId(),

                service.getServiceName());
    }

    private record OperationContext(

            String apiToken,

            String projectId,

            String serviceName

    ) {

        @Override
        public String toString() {

            return "OperationContext[REDACTED]";
        }
    }
}