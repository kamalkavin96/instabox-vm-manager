package com.kamalkavin96.backend.oracle.client;

import com.kamalkavin96.backend.oracle.config.OracleClientFactory;
import com.kamalkavin96.backend.oracle.services.OracleCredentialService;

import com.kamalkavin96.backend.oracle.dto.request.compartment.*;

import com.oracle.bmc.identity.IdentityClient;
import com.oracle.bmc.identity.model.*;
import com.oracle.bmc.identity.requests.*;
import com.oracle.bmc.identity.responses.*;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Component
@Slf4j
@RequiredArgsConstructor
public class OracleCompartmentApiClient {

    private final OracleClientFactory oracleClientFactory;

    private final OracleCredentialService oracleCredentialService;

    private IdentityClient createClient(String tenancyId) {

        return oracleClientFactory.createIdentityClient(
                oracleCredentialService.getCredentials(tenancyId)
        );
    }

    public Tenancy getTenancy(String tenancyId) {

        try (IdentityClient client = createClient(tenancyId)) {

            return client.getTenancy(
                    GetTenancyRequest.builder()
                            .tenancyId(tenancyId)
                            .build()
            ).getTenancy();
        }
    }

    public List<Compartment> getAllCompartments(
            String tenancyId) {

        List<Compartment> compartments = new ArrayList<>();

        Set<String> visitedPages = new HashSet<>();

        String page = null;

        try (IdentityClient client = createClient(tenancyId)) {

            do {

                ListCompartmentsRequest request =
                        ListCompartmentsRequest.builder()
                                .compartmentId(tenancyId)
                                .compartmentIdInSubtree(true)
                                .accessLevel(
                                    ListCompartmentsRequest.AccessLevel.Accessible
                                )
                                .limit(100)
                                .page(page)
                                .build();

                ListCompartmentsResponse response =
                        client.listCompartments(request);

                compartments.addAll(response.getItems());

                page = response.getOpcNextPage();

                if (page != null && !visitedPages.add(page)) {

                    throw new IllegalStateException(
                            "Repeated OCI pagination token"
                    );
                }

            } while (page != null && !page.isBlank());

        }

        log.info(
                "Fetched {} compartments for tenancy {}",
                compartments.size(),
                tenancyId
        );

        return compartments;
    }

    public Compartment getCompartment(
            String tenancyId,
            String compartmentId) {

        try (IdentityClient client = createClient(tenancyId)) {

            return client.getCompartment(
                    GetCompartmentRequest.builder()
                            .compartmentId(compartmentId)
                            .build()
            ).getCompartment();
        }
    }

    public Compartment createCompartment(
            String tenancyId,
            OracleCompartmentCreateRequest request) {

        try (IdentityClient client = createClient(tenancyId)) {

            CreateCompartmentDetails.Builder details =
                    CreateCompartmentDetails.builder()
                            .compartmentId(
                                    request.parentCompartmentId()
                            )
                            .name(request.name())
                            .description(request.description());

            if (request.freeformTags() != null) {

                details.freeformTags(
                        request.freeformTags()
                );
            }

            if (request.definedTags() != null) {

                details.definedTags(
                        request.definedTags()
                );
            }

            CreateCompartmentResponse response =
                    client.createCompartment(
                            CreateCompartmentRequest.builder()
                                    .createCompartmentDetails(
                                            details.build()
                                    )
                                    .opcRetryToken(
                                            UUID.randomUUID().toString()
                                    )
                                    .build()
                    );

            return response.getCompartment();
        }
    }

    public Compartment updateCompartment(
            String tenancyId,
            String compartmentId,
            OracleCompartmentUpdateRequest request) {

        try (IdentityClient client = createClient(tenancyId)) {

            UpdateCompartmentDetails.Builder details =
                    UpdateCompartmentDetails.builder();

            if (request.name() != null) {
                details.name(request.name());
            }

            if (request.description() != null) {
                details.description(request.description());
            }

            if (request.freeformTags() != null) {
                details.freeformTags(request.freeformTags());
            }

            if (request.definedTags() != null) {
                details.definedTags(request.definedTags());
            }

            GetCompartmentResponse existing =
                    client.getCompartment(
                            GetCompartmentRequest.builder()
                                    .compartmentId(compartmentId)
                                    .build()
                    );

            return client.updateCompartment(
                    UpdateCompartmentRequest.builder()
                            .compartmentId(compartmentId)
                            .ifMatch(existing.getEtag())
                            .updateCompartmentDetails(
                                    details.build()
                            )
                            .build()
            ).getCompartment();
        }
    }

    public String deleteCompartment(
            String tenancyId,
            String compartmentId) {

        try (IdentityClient client = createClient(tenancyId)) {

            GetCompartmentResponse existing =
                    client.getCompartment(
                            GetCompartmentRequest.builder()
                                    .compartmentId(compartmentId)
                                    .build()
                    );

            DeleteCompartmentResponse response =
                    client.deleteCompartment(
                            DeleteCompartmentRequest.builder()
                                    .compartmentId(compartmentId)
                                    .ifMatch(existing.getEtag())
                                    .build()
                    );

            return response.getOpcWorkRequestId();
        }
    }

    public String moveCompartment(
            String tenancyId,
            String compartmentId,
            String targetCompartmentId) {

        try (IdentityClient client = createClient(tenancyId)) {

            MoveCompartmentDetails details =
                    MoveCompartmentDetails.builder()
                            .targetCompartmentId(targetCompartmentId)
                            .build();

            MoveCompartmentResponse response =
                    client.moveCompartment(
                            MoveCompartmentRequest.builder()
                                    .compartmentId(compartmentId)
                                    .moveCompartmentDetails(details)
                                    .build()
                    );

            return response.getOpcWorkRequestId();
        }
    }
}