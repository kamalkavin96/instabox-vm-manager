package com.kamalkavin96.backend.aws.client.account;

import java.util.Comparator;
import java.util.List;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.aws.config.AwsClientFactory;
import com.kamalkavin96.backend.aws.dto.request.account.AwsAccountRequest;
import com.kamalkavin96.backend.aws.dto.response.account.AwsIdentityResponse;
import com.kamalkavin96.backend.aws.dto.response.account.AwsRegionResponse;
import com.kamalkavin96.backend.aws.entity.account.AwsAccountEntity;
import com.kamalkavin96.backend.aws.security.AwsAuthenticationService;

import lombok.RequiredArgsConstructor;

import software.amazon.awssdk.auth.credentials.AwsCredentialsProvider;
import software.amazon.awssdk.services.ec2.model.DescribeRegionsRequest;
import software.amazon.awssdk.services.sts.model.GetCallerIdentityRequest;

@Component
@RequiredArgsConstructor
public class AwsAccountApiClient {

    private final AwsClientFactory clientFactory;

    private final AwsAuthenticationService authenticationService;

    public AwsIdentityResponse verify(
            AwsAccountRequest request) {

        try (
            var context = authenticationService
                .createContext(request)
        ) {

            return getIdentity(
                context.provider(),
                request.defaultRegion()
            );
        }
    }

    public AwsIdentityResponse getIdentity(
            AwsAccountEntity account) {

        try (
            var context = authenticationService
                .createContext(account)
        ) {

            return getIdentity(
                context.provider(),
                account.getDefaultRegion()
            );
        }
    }

    private AwsIdentityResponse getIdentity(
            AwsCredentialsProvider provider,
            String region) {

        try (
            var client = clientFactory.createStsClient(
                provider,
                region
            )
        ) {

            var response = client.getCallerIdentity(
                GetCallerIdentityRequest.builder().build()
            );

            return new AwsIdentityResponse(
                response.account(),
                response.arn(),
                response.userId()
            );
        }
    }

    public List<AwsRegionResponse> getRegions(
            AwsAccountEntity account) {

        try (
            var context = authenticationService
                .createContext(account);

            var client = clientFactory.createEc2Client(
                context.provider(),
                account.getDefaultRegion()
            )
        ) {

            return client.describeRegions(
                    DescribeRegionsRequest.builder()
                        .allRegions(true)
                        .build()
                )
                .regions()
                .stream()
                .map(region -> new AwsRegionResponse(
                    region.regionName(),
                    region.endpoint(),
                    region.optInStatus()
                ))
                .sorted(
                    Comparator.comparing(
                        AwsRegionResponse::regionName
                    )
                )
                .toList();
        }
    }
}