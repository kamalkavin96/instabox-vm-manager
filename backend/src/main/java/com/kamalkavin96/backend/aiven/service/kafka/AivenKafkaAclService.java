package com.kamalkavin96.backend.aiven.service.kafka;

import com.kamalkavin96.backend.aiven.client.kafka.AivenKafkaAclApiClient;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaAclResponse;

import com.kamalkavin96.backend.aiven.dto.client.kafka.request.AivenKafkaAclCreateRequest;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaAclDto;

import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialService;
import com.kamalkavin96.backend.aiven.service.credential.AivenCredentialPersistenceService;
import com.kamalkavin96.backend.aiven.service.service.AivenServicePersistenceService;

import jakarta.validation.Validator;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AivenKafkaAclService {

    private final AivenKafkaAclApiClient aclApiClient;

    private final AivenKafkaAclPersistenceService persistenceService;

    private final AivenServicePersistenceService servicePersistenceService;

    private final AivenCredentialService credentialService;

    private final AivenCredentialPersistenceService credentialPersistenceService;

    private final Validator validator;

    @Value("${aiven.kafka.acls.mutations-enabled:false}")
    private boolean mutationsEnabled;

    @Value("${aiven.kafka.acls.wildcard-enabled:false}")
    private boolean wildcardEnabled;

    @Value("${aiven.kafka.acls.admin-enabled:false}")
    private boolean adminEnabled;

    private static final Set<String> PROTECTED_USERS =
            Set.of("avnadmin", "admin", "aiven");

    /**
     * Retrieve local Kafka ACLs.
     */
    public List<AivenKafkaAclResponse> getAcls(
            Long serviceId,
            boolean includeMissing) {

        return persistenceService.findAcls(
                serviceId,
                includeMissing
        );
    }

    /**
     * Retrieve individual local ACL.
     */
    public AivenKafkaAclResponse getAcl(
            Long serviceId,
            String aclId) {

        validateAclId(aclId);

        return persistenceService.findAcl(
                serviceId,
                aclId
        );
    }

    /**
     * Synchronize ACLs from Aiven.
     */
    public List<AivenKafkaAclResponse> syncAcls(
            Long credentialId,
            Long serviceId) {

        OperationContext context =
                prepareOperation(
                        credentialId,
                        serviceId
                );

        var acls = aclApiClient.getAcls(

                context.apiToken(),

                context.projectId(),

                context.serviceName()
        );

        try {

            return persistenceService.syncAcls(

                    credentialId,

                    context.credentialVersion(),

                    serviceId,

                    acls
            );

        } catch (OptimisticLockingFailureException
                 | DataIntegrityViolationException exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Concurrent Kafka ACL synchronization detected"
            );
        }
    }

    /**
     * Create a Kafka ACL.
     */
    public List<AivenKafkaAclDto> createAcl(
            Long credentialId,
            Long serviceId,
            AivenKafkaAclCreateRequest request) {

        requireMutationsEnabled();

        validateCreateRequest(request);

        validatePermissionPolicy(
                request.username(),
                request.topic(),
                request.permission()
        );

        OperationContext context =
                prepareOperation(
                        credentialId,
                        serviceId
                );

        var existingAcls = aclApiClient.getAcls(

                context.apiToken(),

                context.projectId(),

                context.serviceName()
        );

        boolean duplicate = existingAcls.stream()

                .anyMatch(acl ->

                        request.username().equals(acl.username())

                                && request.topic().equals(acl.topic())

                                && request.permission().equals(
                                        acl.permission()
                                )
                );

        if (duplicate) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An identical Kafka ACL already exists"
            );
        }

        return aclApiClient.createAcl(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                request
        );
    }

    /**
     * Delete a Kafka ACL.
     */
    public AivenMessageResponse deleteAcl(
            Long credentialId,
            Long serviceId,
            String aclId,
            String confirmation) {

        requireMutationsEnabled();

        validateAclId(aclId);

        if (!aclId.equals(confirmation)) {

            throw badRequest(
                    "Confirmation must match the ACL ID"
            );
        }

        OperationContext context =
                prepareOperation(
                        credentialId,
                        serviceId
                );

        AivenKafkaAclDto current =
                aclApiClient.getAcls(

                                context.apiToken(),

                                context.projectId(),

                                context.serviceName()
                        )

                        .stream()

                        .filter(acl ->
                                aclId.equals(acl.aclId())
                        )

                        .findFirst()

                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Kafka ACL not found in Aiven"
                                )
                        );

        validatePermissionPolicy(

                current.username(),

                current.topic(),

                current.permission()
        );

        return aclApiClient.deleteAcl(

                context.apiToken(),

                context.projectId(),

                context.serviceName(),

                aclId
        );
    }

    private OperationContext prepareOperation(
            Long credentialId,
            Long serviceId) {

        var service =
                servicePersistenceService.findById(
                        serviceId
                );

        if (!"kafka".equals(service.getServiceType())) {

            throw badRequest(
                    "The selected service is not Kafka"
            );
        }

        var credential =
                credentialPersistenceService.findById(
                        credentialId
                );

        return new OperationContext(

                credentialService.getApiToken(credential),

                credential.getVersion(),

                service.getProject().getProjectId(),

                service.getServiceName()
        );
    }

    private void validateCreateRequest(
            AivenKafkaAclCreateRequest request) {

        if (request == null
                || !validator.validate(request).isEmpty()) {

            throw badRequest(
                    "Invalid Kafka ACL creation request"
            );
        }

        if (!request.username().matches(
                "[A-Za-z0-9._*?-]+"
        )) {

            throw badRequest(
                    "Invalid Kafka username pattern"
            );
        }

        if (!request.topic().matches(
                "[A-Za-z0-9._*?-]+"
        )) {

            throw badRequest(
                    "Invalid Kafka topic pattern"
            );
        }

        if (".".equals(request.topic())
                || "..".equals(request.topic())) {

            throw badRequest(
                    "Invalid Kafka topic pattern"
            );
        }
    }

    private void validatePermissionPolicy(
            String username,
            String topic,
            String permission) {

        if (PROTECTED_USERS.stream()
                .anyMatch(name ->
                        name.equalsIgnoreCase(username)
                )) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "ACLs belonging to protected users cannot be modified"
            );
        }

        if (!adminEnabled
                && "admin".equals(permission)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Administrative Kafka ACL mutations are disabled"
            );
        }

        if (!wildcardEnabled
                && (containsWildcard(username)
                || containsWildcard(topic))) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Wildcard Kafka ACL mutations are disabled"
            );
        }
    }

    private boolean containsWildcard(String value) {

        return value != null
                && (value.contains("*")
                || value.contains("?"));
    }

    private void validateAclId(String aclId) {

        if (aclId == null
                || aclId.isBlank()
                || aclId.length() > 255
                || aclId.contains("/")
                || aclId.contains("\\")
                || ".".equals(aclId)
                || "..".equals(aclId)
                || aclId.chars().anyMatch(
                        Character::isISOControl
                )) {

            throw badRequest("Invalid Kafka ACL ID");
        }
    }

    private void requireMutationsEnabled() {

        if (!mutationsEnabled) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Kafka ACL mutations are disabled"
            );
        }
    }

    private ResponseStatusException badRequest(
            String message) {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                message
        );
    }

    private record OperationContext(

            String apiToken,

            Long credentialVersion,

            String projectId,

            String serviceName

    ) {

        @Override
        public String toString() {

            return "OperationContext[REDACTED]";
        }
    }
}