package com.kamalkavin96.backend.mongodb.atlas.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import lombok.Getter;
import lombok.Setter;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import org.springframework.validation.annotation.Validated;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@Component
@Validated
@ConfigurationProperties(prefix = "mongodb.atlas")
public class AtlasProperties {

        @Valid
        @NotNull
        private Api api = new Api();

        @Valid
        @NotNull
        private Auth auth = new Auth();

        @Valid
        @NotNull
        private Sync sync = new Sync();

        @Valid
        @NotNull
        private Security security = new Security();

        @Valid
        @NotNull
        private Connection connection = new Connection();

        @Getter
        @Setter
        public static class Api {

                @NotBlank
                private String baseUrl = "https://cloud.mongodb.com/api/atlas/v2";

                @NotBlank
                private String oauthTokenUrl = "https://cloud.mongodb.com/api/oauth/token";

                @NotBlank
                private String mediaType = "application/vnd.atlas.2025-03-12+json";

                @NotNull
                private Duration connectTimeout = Duration.ofSeconds(10);

                @NotNull
                private Duration readTimeout = Duration.ofSeconds(30);

                @NotNull
                private Duration connectionRequestTimeout = Duration.ofSeconds(10);

                @Min(1)
                private int maxConnections = 50;

                @Min(1)
                private int maxConnectionsPerRoute = 10;

                @Min(1)
                @Max(500)
                private int pageSize = 100;
        }

        @Getter
        @Setter
        public static class Auth {

                @NotNull
                private Duration tokenExpiryBuffer = Duration.ofSeconds(60);
        }

        @Getter
        @Setter
        public static class Sync {

                @Min(1)
                private int maxConcurrency = 5;

                @Min(0)
                private int maxRetries = 3;

                @NotNull
                private Duration retryDelay = Duration.ofSeconds(2);
        }

        @Getter
        @Setter
        public static class Security {

                @NotBlank
                private String encryptionKey;
        }

        @Getter
        @Setter
        public static class Connection {

                @NotNull
                private Duration connectTimeout = Duration.ofSeconds(10);

                @NotNull
                private Duration socketTimeout = Duration.ofSeconds(15);

                @NotNull
                private Duration serverSelectionTimeout = Duration.ofSeconds(10);

                @Min(1)
                private int maxPoolSize = 10;

                @Min(0)
                private int minPoolSize = 0;

                @NotNull
                private Duration maxIdleTime = Duration.ofSeconds(60);

                private boolean tlsEnabled = true;

                private List<String> allowedHosts = new ArrayList<>(List.of("*.mongodb.net"));

                private List<Integer> allowedPorts = new ArrayList<>(List.of(27017));

                private boolean allowInsecureTls = false;
        }
}