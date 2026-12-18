package com.kamalkavin96.backend.mongodb.atlas.client.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AtlasConnectionStringsResponse(

        String standard,
        String standardSrv,
        @JsonProperty("private")
        String privateConnectionString,

        String privateSrv,
        Map<String, String> awsPrivateLink,
        Map<String, String> awsPrivateLinkSrv,
        List<PrivateEndpoint> privateEndpoint
    ) {
        @JsonIgnoreProperties(ignoreUnknown = true)
        public record PrivateEndpoint(

                String connectionString,
                String srvConnectionString,
                String srvShardOptimizedConnectionString,
                String type,
                List<Endpoint> endpoints
            ) {
                @Override
                public String toString() {
                    return "PrivateEndpoint{connectionStrings=REDACTED}";
                }
        }

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Endpoint(

                String endpointId,
                String providerName,
                String region
            ) {}

        @Override
        public String toString() {
            return "AtlasConnectionStringsResponse{" + "connectionStrings=REDACTED" + '}';
        }
}
