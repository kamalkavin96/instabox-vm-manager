package com.kamalkavin96.backend.mongodb.atlas.config;

import org.apache.hc.client5.http.config.ConnectionConfig;
import org.apache.hc.client5.http.config.RequestConfig;

import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.client5.http.impl.classic.HttpClients;

import org.apache.hc.client5.http.impl.io.PoolingHttpClientConnectionManager;
import org.apache.hc.client5.http.impl.io.PoolingHttpClientConnectionManagerBuilder;

import org.apache.hc.core5.util.TimeValue;
import org.apache.hc.core5.util.Timeout;

import org.springframework.beans.factory.annotation.Qualifier;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
public class AtlasHttpClientConfig {

    // Shared Connection Pool

    @Bean(name = "atlasConnectionManager", destroyMethod = "close")
    public PoolingHttpClientConnectionManager atlasConnectionManager(
            AtlasProperties properties) {

        AtlasProperties.Api api = properties.getApi();

        ConnectionConfig connectionConfig = ConnectionConfig.custom()

                .setConnectTimeout(
                        Timeout.ofMilliseconds(
                                api.getConnectTimeout()
                                        .toMillis()))

                .setSocketTimeout(
                        Timeout.ofMilliseconds(
                                api.getReadTimeout()
                                        .toMillis()))

                .setValidateAfterInactivity(
                        TimeValue.ofSeconds(5))

                .build();

        return PoolingHttpClientConnectionManagerBuilder
                .create()

                .setMaxConnTotal(
                        api.getMaxConnections())

                .setMaxConnPerRoute(
                        api.getMaxConnectionsPerRoute())

                .setDefaultConnectionConfig(
                        connectionConfig)

                .build();
    }

    // Shared Apache HTTP Client

    @Bean(name = "atlasHttpClient", destroyMethod = "close")
    public CloseableHttpClient atlasHttpClient(

            AtlasProperties properties,

            @Qualifier("atlasConnectionManager") PoolingHttpClientConnectionManager connectionManager) {

        AtlasProperties.Api api = properties.getApi();

        RequestConfig requestConfig = RequestConfig.custom()

                .setConnectionRequestTimeout(
                        Timeout.ofMilliseconds(
                                api.getConnectionRequestTimeout()
                                        .toMillis()))

                .setResponseTimeout(
                        Timeout.ofMilliseconds(
                                api.getReadTimeout()
                                        .toMillis()))

                .build();

        return HttpClients.custom()

                .setConnectionManager(
                        connectionManager)

                .setConnectionManagerShared(true)

                .setDefaultRequestConfig(
                        requestConfig)

                .disableAutomaticRetries()

                .disableRedirectHandling()

                .disableCookieManagement()

                .disableAuthCaching()

                .build();
    }
}