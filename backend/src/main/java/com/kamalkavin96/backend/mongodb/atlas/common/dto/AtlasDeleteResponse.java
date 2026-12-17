package com.kamalkavin96.backend.mongodb.atlas.common.dto;

import java.time.Instant;
import java.util.UUID;

public record AtlasDeleteResponse(

        boolean success,

        UUID resourceId,

        String resourceType,

        String message,

        long deletedAccounts,

        long deletedOrganizations,

        long deletedProjects,

        long deletedClusters,

        long deletedConnections,

        Instant timestamp

) {

    public static AtlasDeleteResponse of(

            UUID resourceId,

            String resourceType,

            long deletedAccounts,

            long deletedOrganizations,

            long deletedProjects,

            long deletedClusters,

            long deletedConnections

    ) {

        return new AtlasDeleteResponse(

                true,

                resourceId,

                resourceType,

                resourceType
                        + " removed from Cloud Manager successfully",

                deletedAccounts,

                deletedOrganizations,

                deletedProjects,

                deletedClusters,

                deletedConnections,

                Instant.now());
    }

    public long totalDeleted() {

        return deletedAccounts
                + deletedOrganizations
                + deletedProjects
                + deletedClusters
                + deletedConnections;
    }
}