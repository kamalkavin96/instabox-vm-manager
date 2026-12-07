package com.kamalkavin96.backend.aws.config;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.aws.properties.AwsApiProperties;

import lombok.RequiredArgsConstructor;

import software.amazon.awssdk.auth.credentials.AwsCredentialsProvider;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.ec2.Ec2Client;
import software.amazon.awssdk.services.iam.IamClient;
import software.amazon.awssdk.services.sts.StsClient;

import software.amazon.awssdk.services.dynamodb.DynamoDbClient;

@Component
@RequiredArgsConstructor
public class AwsClientFactory {

    private final AwsApiProperties properties;

    private UrlConnectionHttpClient.Builder httpClientBuilder() {

        return UrlConnectionHttpClient.builder()
                .connectionTimeout(properties.getConnectTimeout())
                .socketTimeout(properties.getReadTimeout());
    }

    public StsClient createStsClient(
            AwsCredentialsProvider provider,
            String region) {

        return StsClient.builder()
                .region(Region.of(region))
                .credentialsProvider(provider)
                .httpClientBuilder(httpClientBuilder())
                .build();
    }

    public Ec2Client createEc2Client(
            AwsCredentialsProvider provider,
            String region) {

        return Ec2Client.builder()
                .region(Region.of(region))
                .credentialsProvider(provider)
                .httpClientBuilder(httpClientBuilder())
                .build();
    }

    public IamClient createIamClient(
            AwsCredentialsProvider provider,
            String region) {

        return IamClient.builder()
                .region(Region.of(region))
                .credentialsProvider(provider)
                .httpClientBuilder(httpClientBuilder())
                .build();
    }

    public DynamoDbClient createDynamoDbClient(
            AwsCredentialsProvider provider,
            String region) {

        return DynamoDbClient.builder()
                .credentialsProvider(provider)
                .region(Region.of(region))
                .httpClientBuilder(httpClientBuilder())
                .build();
    }
}