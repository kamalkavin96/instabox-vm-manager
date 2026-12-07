package com.kamalkavin96.backend.oracle.config;

import com.kamalkavin96.backend.oracle.model.OracleCredentials;
import com.kamalkavin96.backend.oracle.properties.OracleApiProperties;

import com.oracle.bmc.ClientConfiguration;
import com.oracle.bmc.Region;
import com.oracle.bmc.auth.AuthenticationDetailsProvider;
import com.oracle.bmc.core.BlockstorageClient;
import com.oracle.bmc.core.ComputeClient;
import com.oracle.bmc.core.VirtualNetworkClient;
import com.oracle.bmc.identity.IdentityClient;
import com.oracle.bmc.objectstorage.ObjectStorageClient;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class OracleClientFactory {

        private final OracleAuthenticationProviderFactory authenticationProviderFactory;

        private final OracleApiProperties apiProperties;

        public IdentityClient createIdentityClient(
                        OracleCredentials credentials) {

                return createIdentityClient(
                                credentials,
                                credentials.region());
        }

        public IdentityClient createIdentityClient(
                        OracleCredentials credentials,
                        String region) {

                return IdentityClient.builder()

                                .configuration(
                                                createClientConfiguration())

                                .region(
                                                Region.fromRegionId(region))

                                .build(
                                                authenticationProviderFactory
                                                                .create(credentials));
        }

        public ClientConfiguration createClientConfiguration() {

                return ClientConfiguration.builder()

                                .connectionTimeoutMillis(
                                                Math.toIntExact(
                                                                apiProperties
                                                                                .getConnectTimeout()
                                                                                .toMillis()))

                                .readTimeoutMillis(
                                                Math.toIntExact(
                                                                apiProperties
                                                                                .getReadTimeout()
                                                                                .toMillis()))

                                .build();
        }

        public ComputeClient createComputeClient(
                        AuthenticationDetailsProvider provider,
                        String region) {

                ComputeClient client = ComputeClient.builder()
                                .build(provider);

                client.setRegion(region);

                return client;
        }

        public VirtualNetworkClient createVirtualNetworkClient(
                        AuthenticationDetailsProvider provider,
                        String region) {

                VirtualNetworkClient client = VirtualNetworkClient.builder()
                                .build(provider);

                client.setRegion(region);

                return client;
        }

        public BlockstorageClient createBlockStorageClient(
                        AuthenticationDetailsProvider provider,
                        String region) {

                return BlockstorageClient.builder()

                                .configuration(createClientConfiguration())

                                .region(Region.fromRegionId(region))

                                .build(provider);
        }

        public IdentityClient createRegionalIdentityClient(
                        AuthenticationDetailsProvider provider,
                        String region) {

                IdentityClient client = IdentityClient.builder()
                                .build(provider);

                client.setRegion(region);

                return client;
        }

        public ObjectStorageClient createObjectStorageClient(
                        AuthenticationDetailsProvider provider,
                        String region) {

                return ObjectStorageClient.builder()
                                .configuration(createClientConfiguration())
                                .region(Region.fromRegionId(region))
                                .build(provider);
        }

}