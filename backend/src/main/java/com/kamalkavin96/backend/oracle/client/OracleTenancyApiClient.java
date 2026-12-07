package com.kamalkavin96.backend.oracle.client;

import com.kamalkavin96.backend.oracle.config.OracleClientFactory;

import com.kamalkavin96.backend.oracle.model.OracleCredentials;

import com.kamalkavin96.backend.oracle.dto.response.tenancy.OracleTenancyDetailsDto;
import com.kamalkavin96.backend.oracle.dto.response.tenancy.OracleRegionResponse;
import com.kamalkavin96.backend.oracle.dto.response.tenancy.OracleAvailableRegionResponse;

import com.oracle.bmc.identity.IdentityClient;

import com.oracle.bmc.identity.model.Tenancy;
import com.oracle.bmc.identity.model.User;
import com.oracle.bmc.identity.model.RegionSubscription;

import com.oracle.bmc.identity.requests.GetTenancyRequest;
import com.oracle.bmc.identity.requests.GetUserRequest;
import com.oracle.bmc.identity.requests.ListRegionSubscriptionsRequest;
import com.oracle.bmc.identity.requests.ListRegionsRequest;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
public class OracleTenancyApiClient {

    private final OracleClientFactory oracleClientFactory;

    // GET TENANCY DETAILS

    public OracleTenancyDetailsDto getTenancy(
            OracleCredentials credentials
    ) {

        try (IdentityClient client =
                     oracleClientFactory
                             .createIdentityClient(credentials)) {

            Tenancy tenancy = client.getTenancy(

                    GetTenancyRequest.builder()

                            .tenancyId(
                                    credentials.tenancyId()
                            )

                            .build()

            ).getTenancy();

            Map<String, Object> details =
                    new LinkedHashMap<>();

            details.put(
                    "id",
                    tenancy.getId()
            );

            details.put(
                    "name",
                    tenancy.getName()
            );

            details.put(
                    "description",
                    tenancy.getDescription()
            );

            details.put(
                    "homeRegionKey",
                    tenancy.getHomeRegionKey()
            );

            details.put(
                    "freeformTags",
                    tenancy.getFreeformTags()
            );

            details.put(
                    "definedTags",
                    tenancy.getDefinedTags()
            );

            return new OracleTenancyDetailsDto(

                    tenancy.getId(),

                    tenancy.getName(),

                    tenancy.getDescription(),

                    tenancy.getHomeRegionKey(),

                    details

            );
        }
    }

    // GET SUBSCRIBED REGIONS

    public List<OracleRegionResponse> getSubscribedRegions(
            OracleCredentials credentials
    ) {

        try (IdentityClient client =
                     oracleClientFactory
                             .createIdentityClient(credentials)) {

            List<RegionSubscription> subscriptions =
                    client.listRegionSubscriptions(

                            ListRegionSubscriptionsRequest
                                    .builder()

                                    .tenancyId(
                                            credentials.tenancyId()
                                    )

                                    .build()

                    ).getItems();

            return subscriptions.stream()

                    .map(region ->
                            new OracleRegionResponse(

                                    region.getRegionName(),

                                    region.getRegionKey(),

                                    region.getStatus() == null
                                            ? null
                                            : region.getStatus().getValue(),

                                    region.getIsHomeRegion()

                            )
                    )

                    .toList();
        }
    }

    // GET ALL AVAILABLE OCI REGIONS

    public List<OracleAvailableRegionResponse> getAvailableRegions(
            OracleCredentials credentials
    ) {

        try (IdentityClient client =
                     oracleClientFactory
                             .createIdentityClient(credentials)) {

            return client.listRegions(

                            ListRegionsRequest.builder()
                                    .build()

                    )

                    .getItems()

                    .stream()

                    .map(region ->
                            new OracleAvailableRegionResponse(

                                    region.getName(),

                                    region.getKey()

                            )
                    )

                    .toList();
        }
    }

    // GET AUTHENTICATED IAM USER

    public Map<String, Object> getUser(
            OracleCredentials credentials
    ) {

        try (IdentityClient client =
                     oracleClientFactory
                             .createIdentityClient(credentials)) {

            User user = client.getUser(

                    GetUserRequest.builder()

                            .userId(
                                    credentials.userId()
                            )

                            .build()

            ).getUser();

            Map<String, Object> result =
                    new LinkedHashMap<>();

            result.put(
                    "id",
                    user.getId()
            );

            result.put(
                    "name",
                    user.getName()
            );

            result.put(
                    "description",
                    user.getDescription()
            );

            result.put(
                    "email",
                    user.getEmail()
            );

            result.put(
                    "emailVerified",
                    user.getEmailVerified()
            );

            result.put(
                    "lifecycleState",
                    user.getLifecycleState() == null
                            ? null
                            : user.getLifecycleState().getValue()
            );

            result.put(
                    "timeCreated",
                    user.getTimeCreated() == null
                            ? null
                            : user.getTimeCreated()
                                    .toInstant()
                                    .toString()
            );

            result.put(
                    "isMfaActivated",
                    user.getIsMfaActivated()
            );

            return result;
        }
    }
}