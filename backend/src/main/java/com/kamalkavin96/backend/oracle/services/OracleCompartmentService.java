package com.kamalkavin96.backend.oracle.services;

import com.kamalkavin96.backend.oracle.client.OracleCompartmentApiClient;

import com.kamalkavin96.backend.oracle.dto.request.compartment.*;
import com.kamalkavin96.backend.oracle.dto.response.compartment.*;

import com.kamalkavin96.backend.oracle.entity.OracleCompartmentEntity;
import com.kamalkavin96.backend.oracle.mapper.OracleCompartmentMapper;

import com.kamalkavin96.backend.oracle.repository.OracleCompartmentRepository;
import com.kamalkavin96.backend.oracle.repository.OracleTenancyRepository;

import com.oracle.bmc.identity.model.Compartment;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;

@Service
@Slf4j
@RequiredArgsConstructor
public class OracleCompartmentService {

    private final OracleCompartmentApiClient compartmentApiClient;

    private final OracleCompartmentRepository compartmentRepository;

    private final OracleTenancyRepository tenancyRepository;

    private final OracleCompartmentPersistenceService persistenceService;

    public List<OracleCompartmentResponse> getAllCompartments() {

        return OracleCompartmentMapper.toResponseList(
                compartmentRepository.findAllByOrderByNameAsc()
        );
    }

    public List<OracleCompartmentResponse> getCompartmentsByTenancy(
            String tenancyId) {

        validateTenancy(tenancyId);

        return OracleCompartmentMapper.toResponseList(
                compartmentRepository
                        .findByTenancyIdOrderByNameAsc(tenancyId)
        );
    }

    public OracleCompartmentResponse getCompartmentById(Long id) {

        return compartmentRepository.findById(id)
                .map(OracleCompartmentMapper::toResponse)
                .orElseThrow(() ->
                        notFound("Compartment not found")
                );
    }

    public OracleCompartmentResponse getCompartment(
            String tenancyId,
            String compartmentId) {

        return OracleCompartmentMapper.toResponse(
                findCompartment(tenancyId, compartmentId)
        );
    }

    public List<OracleCompartmentResponse> getChildren(
            String tenancyId,
            String parentCompartmentId) {

        validateTenancy(tenancyId);

        return OracleCompartmentMapper.toResponseList(
                compartmentRepository
                        .findByTenancyIdAndParentCompartmentIdOrderByNameAsc(
                                tenancyId,
                                parentCompartmentId
                        )
        );
    }

    public List<OracleCompartmentResponse> getByStatus(
            String tenancyId,
            String status) {

        validateTenancy(tenancyId);

        return OracleCompartmentMapper.toResponseList(
                compartmentRepository
                        .findByTenancyIdAndLifecycleStateOrderByNameAsc(
                                tenancyId,
                                status.toUpperCase(Locale.ROOT)
                        )
        );
    }

    public Map<String, Object> getCompartmentDetails(
            String tenancyId,
            String compartmentId) {

        Map<String, Object> details =
                findCompartment(
                        tenancyId,
                        compartmentId
                ).getCompartmentDetails();

        return details == null ? Map.of() : details;
    }

    public List<OracleCompartmentResponse> syncCompartments(
            String tenancyId) {

        validateTenancy(tenancyId);

        List<OracleCompartmentEntity> entities =
                new ArrayList<>();

        entities.add(
                OracleCompartmentMapper.toRootEntity(
                        compartmentApiClient.getTenancy(tenancyId)
                )
        );

        List<Compartment> compartments =
                compartmentApiClient.getAllCompartments(tenancyId);

        compartments.stream()
                .filter(item -> !tenancyId.equals(item.getId()))
                .map(item ->
                        OracleCompartmentMapper.toEntity(
                                tenancyId,
                                item
                        )
                )
                .forEach(entities::add);

        persistenceService.reconcileCompartments(
                tenancyId,
                entities
        );

        return getCompartmentsByTenancy(tenancyId);
    }

    public OracleCompartmentResponse syncCompartment(
            String tenancyId,
            String compartmentId) {

        validateTenancy(tenancyId);

        OracleCompartmentEntity entity;

        if (tenancyId.equals(compartmentId)) {

            entity = OracleCompartmentMapper.toRootEntity(
                    compartmentApiClient.getTenancy(tenancyId)
            );

        } else {

            findCompartment(tenancyId, compartmentId);

            entity = OracleCompartmentMapper.toEntity(
                    tenancyId,
                    compartmentApiClient.getCompartment(
                            tenancyId,
                            compartmentId
                    )
            );
        }

        return OracleCompartmentMapper.toResponse(
                persistenceService.upsertCompartment(entity)
        );
    }

    public OracleCompartmentResponse createCompartment(
            String tenancyId,
            OracleCompartmentCreateRequest request) {

        validateTenancy(tenancyId);

        validateActiveParent(
                tenancyId,
                request.parentCompartmentId()
        );

        Compartment compartment =
                compartmentApiClient.createCompartment(
                        tenancyId,
                        request
                );

        OracleCompartmentEntity entity =
                OracleCompartmentMapper.toEntity(
                        tenancyId,
                        compartment
                );

        return OracleCompartmentMapper.toResponse(
                persistenceService.upsertCompartment(entity)
        );
    }

    public OracleCompartmentResponse updateCompartment(
            String tenancyId,
            String compartmentId,
            OracleCompartmentUpdateRequest request) {

        OracleCompartmentEntity existing =
                findCompartment(tenancyId, compartmentId);

        validateMutable(existing);

        if (request.name() == null
                && request.description() == null
                && request.freeformTags() == null
                && request.definedTags() == null) {

            throw badRequest("No update fields supplied");
        }

        Compartment compartment =
                compartmentApiClient.updateCompartment(
                        tenancyId,
                        compartmentId,
                        request
                );

        return OracleCompartmentMapper.toResponse(
                persistenceService.upsertCompartment(
                        OracleCompartmentMapper.toEntity(
                                tenancyId,
                                compartment
                        )
                )
        );
    }

    public Map<String, Object> deleteCompartment(
            String tenancyId,
            String compartmentId) {

        OracleCompartmentEntity existing =
                findCompartment(tenancyId, compartmentId);

        validateMutable(existing);

        boolean hasChildren = compartmentRepository
                .findByTenancyIdAndParentCompartmentIdOrderByNameAsc(
                        tenancyId,
                        compartmentId
                )
                .stream()
                .anyMatch(child ->
                        !"DELETED".equalsIgnoreCase(
                                child.getLifecycleState()
                        )
                );

        if (hasChildren) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Compartment contains child compartments"
            );
        }

        String workRequestId =
                compartmentApiClient.deleteCompartment(
                        tenancyId,
                        compartmentId
                );

        persistenceService.markDeleting(
                tenancyId,
                compartmentId
        );

        return operationResponse(
                compartmentId,
                workRequestId,
                "DELETE"
        );
    }

    public Map<String, Object> moveCompartment(
            String tenancyId,
            String compartmentId,
            OracleCompartmentMoveRequest request) {

        OracleCompartmentEntity existing =
                findCompartment(tenancyId, compartmentId);

        validateMutable(existing);

        String targetId = request.targetCompartmentId();

        if (Objects.equals(
                existing.getParentCompartmentId(),
                targetId)) {

            throw badRequest(
                    "Compartment already belongs to this parent"
            );
        }

        validateActiveParent(tenancyId, targetId);

        validateMoveHierarchy(
                tenancyId,
                compartmentId,
                targetId
        );

        String workRequestId =
                compartmentApiClient.moveCompartment(
                        tenancyId,
                        compartmentId,
                        targetId
                );

        return operationResponse(
                compartmentId,
                workRequestId,
                "MOVE"
        );
    }

    public List<OracleCompartmentTreeResponse> getCompartmentTree(
            String tenancyId) {

        List<OracleCompartmentResponse> compartments =
                getCompartmentsByTenancy(tenancyId);

        Map<String, List<OracleCompartmentResponse>> childrenMap =
                new HashMap<>();

        Set<String> knownIds = new HashSet<>();

        compartments.forEach(item ->
                knownIds.add(item.compartmentId())
        );

        List<OracleCompartmentResponse> roots =
                new ArrayList<>();

        for (OracleCompartmentResponse item : compartments) {

            if (item.rootCompartment()
                    || item.parentCompartmentId() == null
                    || !knownIds.contains(
                            item.parentCompartmentId()
                    )) {

                roots.add(item);

            } else {

                childrenMap.computeIfAbsent(
                        item.parentCompartmentId(),
                        key -> new ArrayList<>()
                ).add(item);
            }
        }

        return roots.stream()
                .map(root ->
                        buildTree(
                                root,
                                childrenMap,
                                new HashSet<>()
                        )
                )
                .toList();
    }

    private OracleCompartmentTreeResponse buildTree(
            OracleCompartmentResponse compartment,
            Map<String, List<OracleCompartmentResponse>> childrenMap,
            Set<String> ancestors) {

        if (!ancestors.add(compartment.compartmentId())) {

            return new OracleCompartmentTreeResponse(
                    compartment,
                    List.of()
            );
        }

        List<OracleCompartmentTreeResponse> children =
                childrenMap
                        .getOrDefault(
                                compartment.compartmentId(),
                                List.of()
                        )
                        .stream()
                        .filter(child ->
                                !ancestors.contains(
                                        child.compartmentId()
                                )
                        )
                        .map(child ->
                                buildTree(
                                        child,
                                        childrenMap,
                                        new HashSet<>(ancestors)
                                )
                        )
                        .toList();

        return new OracleCompartmentTreeResponse(
                compartment,
                children
        );
    }

    private void validateMoveHierarchy(
            String tenancyId,
            String compartmentId,
            String targetId) {

        String currentId = targetId;

        Set<String> visited = new HashSet<>();

        while (currentId != null) {

            if (compartmentId.equals(currentId)) {

                throw badRequest(
                        "Cannot move a compartment into itself "
                        + "or its descendant"
                );
            }

            if (!visited.add(currentId)) {

                throw badRequest(
                        "Invalid compartment hierarchy"
                );
            }

            if (tenancyId.equals(currentId)) {
                return;
            }

            OracleCompartmentEntity parent =
                    findCompartment(tenancyId, currentId);

            currentId = parent.getParentCompartmentId();
        }

        throw badRequest(
                "Unable to validate target hierarchy. Synchronize first."
        );
    }

    private void validateActiveParent(
            String tenancyId,
            String parentId) {

        if (tenancyId.equals(parentId)) {
            return;
        }

        OracleCompartmentEntity parent =
                findCompartment(tenancyId, parentId);

        if (!"ACTIVE".equalsIgnoreCase(
                parent.getLifecycleState())) {

            throw badRequest(
                    "Parent compartment must be active"
            );
        }
    }

    private void validateMutable(
            OracleCompartmentEntity entity) {

        if (entity.isRootCompartment()) {

            throw badRequest(
                    "Root compartment cannot be modified "
                    + "through the compartment API"
            );
        }

        if (!"ACTIVE".equalsIgnoreCase(
                entity.getLifecycleState())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Compartment must be active"
            );
        }
    }

    private OracleCompartmentEntity findCompartment(
            String tenancyId,
            String compartmentId) {

        return compartmentRepository
                .findByTenancyIdAndCompartmentId(
                        tenancyId,
                        compartmentId
                )
                .orElseThrow(() ->
                        notFound("Compartment not found")
                );
    }

    private void validateTenancy(String tenancyId) {

        if (!tenancyRepository.existsByTenancyId(tenancyId)) {

            throw notFound("Oracle tenancy not found");
        }
    }

    private Map<String, Object> operationResponse(
            String compartmentId,
            String workRequestId,
            String operation) {

        Map<String, Object> response =
                new LinkedHashMap<>();

        response.put("compartmentId", compartmentId);
        response.put("workRequestId", workRequestId);
        response.put("operation", operation);
        response.put("status", "ACCEPTED");

        return response;
    }

    private ResponseStatusException notFound(String message) {

        return new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                message
        );
    }

    private ResponseStatusException badRequest(String message) {

        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                message
        );
    }
}