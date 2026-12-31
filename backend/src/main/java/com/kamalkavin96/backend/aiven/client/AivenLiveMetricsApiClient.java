package com.kamalkavin96.backend.aiven.client;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.exception.AivenException;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import java.util.Map;

@Component
public class AivenLiveMetricsApiClient {
    private final RestClient rest;

    public AivenLiveMetricsApiClient(@Qualifier("aivenRestClient") RestClient rest) {
        this.rest = rest;
    }

    public JsonNode fetch(String token, String project, String service, String period) {
        // Aiven uses POST for this read-only metrics query. No provider mutation.
        var body = rest.post()
                .uri(builder -> builder.path("/project/{project}/service/{service}/metrics").build(project, service))
                .header(HttpHeaders.AUTHORIZATION, "aivenv1 " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.APPLICATION_JSON)
                .body(Map.of("period", period))
                .retrieve().body(JsonNode.class);

        if (body == null || !body.path("metrics").isObject()
                || (body.path("errors").isArray() && body.path("errors").size() > 0)) {
            throw new AivenException(AivenErrorCode.PROVIDER_REQUEST_FAILED);
        }
        return body.path("metrics");
    }
}
