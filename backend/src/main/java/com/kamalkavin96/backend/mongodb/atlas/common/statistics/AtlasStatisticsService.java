package com.kamalkavin96.backend.mongodb.atlas.common.statistics;

import com.kamalkavin96.backend.mongodb.atlas.account.dto.AtlasAccountSummaryResponse;

import com.kamalkavin96.backend.mongodb.atlas.organization.dto.AtlasOrganizationSummaryResponse;

import com.kamalkavin96.backend.mongodb.atlas.project.dto.AtlasProjectSummaryResponse;

import com.kamalkavin96.backend.mongodb.atlas.cluster.dto.AtlasClusterSummaryResponse;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(
        readOnly = true,
        isolation = Isolation.REPEATABLE_READ
)
public class AtlasStatisticsService {

    private final AtlasStatisticsRepository statisticsRepository;


    // ==================================================
    // ACCOUNT SUMMARY
    // ==================================================

    public AtlasAccountSummaryResponse getAccountSummary(
            UUID accountId
    ) {

        var accounts =
                statisticsRepository.getAccountStatistics(
                        accountId
                );

        var organizations =
                statisticsRepository.getOrganizationStatistics(

                        accountId,

                        null
                );

        var projects =
                statisticsRepository.getProjectStatistics(

                        accountId,

                        null,

                        null
                );

        var clusters =
                statisticsRepository.getClusterStatistics(

                        accountId,

                        null,

                        null,

                        null
                );

        var connections =
                statisticsRepository.getConnectionStatistics(

                        accountId,

                        null,

                        null,

                        null
                );

        return new AtlasAccountSummaryResponse(

                accountId,

                accounts.total(),
                accounts.enabled(),
                accounts.disabled(),
                accounts.active(),
                accounts.invalidCredentials(),
                accounts.accessDenied(),
                accounts.apiKeys(),
                accounts.serviceAccounts(),
                accounts.syncing(),

                organizations.total(),

                projects.total(),

                clusters.total(),
                clusters.free(),
                clusters.flex(),
                clusters.dedicated(),
                clusters.unknownDeployment(),

                connections.total()
        );
    }


    // ==================================================
    // ORGANIZATION SUMMARY
    // ==================================================

    public AtlasOrganizationSummaryResponse getOrganizationSummary(

            UUID accountId,

            UUID organizationId
    ) {

        var organizations =
                statisticsRepository.getOrganizationStatistics(

                        accountId,

                        organizationId
                );

        var projects =
                statisticsRepository.getProjectStatistics(

                        accountId,

                        organizationId,

                        null
                );

        var clusters =
                statisticsRepository.getClusterStatistics(

                        accountId,

                        organizationId,

                        null,

                        null
                );

        var connections =
                statisticsRepository.getConnectionStatistics(

                        accountId,

                        organizationId,

                        null,

                        null
                );

        return new AtlasOrganizationSummaryResponse(

                accountId,

                organizationId,

                organizations.total(),
                organizations.active(),
                organizations.unavailable(),
                organizations.unknown(),

                organizations.synced(),
                organizations.syncing(),
                organizations.partiallySynced(),
                organizations.failed(),

                projects.total(),

                clusters.total(),
                clusters.free(),
                clusters.flex(),
                clusters.dedicated(),
                clusters.unknownDeployment(),

                connections.total()
        );
    }


    // ==================================================
    // PROJECT SUMMARY
    // ==================================================

    public AtlasProjectSummaryResponse getProjectSummary(

            UUID accountId,

            UUID organizationId,

            UUID projectId
    ) {

        var projects =
                statisticsRepository.getProjectStatistics(

                        accountId,

                        organizationId,

                        projectId
                );

        var clusters =
                statisticsRepository.getClusterStatistics(

                        accountId,

                        organizationId,

                        projectId,

                        null
                );

        var connections =
                statisticsRepository.getConnectionStatistics(

                        accountId,

                        organizationId,

                        projectId,

                        null
                );

        return new AtlasProjectSummaryResponse(

                accountId,

                organizationId,

                projectId,

                projects.total(),
                projects.active(),
                projects.unavailable(),
                projects.unknown(),

                projects.synced(),
                projects.syncing(),
                projects.partiallySynced(),
                projects.failed(),

                clusters.total(),
                clusters.free(),
                clusters.flex(),
                clusters.dedicated(),
                clusters.unknownDeployment(),

                connections.total()
        );
    }


    // ==================================================
    // CLUSTER SUMMARY
    // ==================================================

    public AtlasClusterSummaryResponse getClusterSummary(

            UUID accountId,

            UUID organizationId,

            UUID projectId,

            UUID clusterId
    ) {

        var clusters =
                statisticsRepository.getClusterStatistics(

                        accountId,

                        organizationId,

                        projectId,

                        clusterId
                );

        var connections =
                statisticsRepository.getConnectionStatistics(

                        accountId,

                        organizationId,

                        projectId,

                        clusterId
                );

        return new AtlasClusterSummaryResponse(

                accountId,

                organizationId,

                projectId,

                clusterId,

                clusters.total(),

                clusters.free(),
                clusters.flex(),
                clusters.dedicated(),
                clusters.unknownDeployment(),

                clusters.aws(),
                clusters.gcp(),
                clusters.azure(),
                clusters.otherProvider(),

                clusters.active(),
                clusters.unavailable(),
                clusters.unknownResource(),

                clusters.idle(),
                clusters.creating(),
                clusters.updating(),
                clusters.deleting(),

                clusters.paused(),
                clusters.unpaused(),
                clusters.unknownPaused(),

                clusters.backupEnabled(),
                clusters.backupDisabled(),
                clusters.unknownBackup(),

                clusters.pending(),
                clusters.syncing(),
                clusters.synced(),
                clusters.partiallySynced(),
                clusters.failed(),

                connections.total()
        );
    }


    // ==================================================
    // CONNECTION STATISTICS
    // ==================================================

    public AtlasStatisticsRepository.ConnectionStatistics
    getConnectionStatistics(

            UUID accountId,

            UUID organizationId,

            UUID projectId,

            UUID clusterId
    ) {

        return statisticsRepository.getConnectionStatistics(

                accountId,

                organizationId,

                projectId,

                clusterId
        );
    }
}