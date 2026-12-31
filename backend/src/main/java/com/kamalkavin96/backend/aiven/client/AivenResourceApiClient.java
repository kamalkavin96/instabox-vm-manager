package com.kamalkavin96.backend.aiven.client;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.constant.AivenResourceKind;
import com.kamalkavin96.backend.aiven.exception.AivenException;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;

import java.util.Map;

@Component
public class AivenResourceApiClient {
    private static final String SERVICE = "/project/{project}/service/{service}";
    private final RestClient rest;

    public AivenResourceApiClient(@Qualifier("aivenRestClient") RestClient rest) {
        this.rest = rest;
    }

    public JsonNode list(String token, String project, String service, AivenResourceKind kind, String after) {
        var response = rest.get().uri(builder -> {
            // Service details contain service users; explicitly exclude secrets.
            var uri = builder.path(SERVICE + (kind == AivenResourceKind.USERS ? "" : "/" + kind.path));
            if (kind == AivenResourceKind.USERS) uri.queryParam("include_secrets", false);
            if (kind == AivenResourceKind.DATABASES) {
                uri.queryParam("maxItems", 250);
                if (after != null) return uri.queryParam("after", "{after}").build(project, service, after);
            }
            return uri.build(project, service);
        }).header(HttpHeaders.AUTHORIZATION, "aivenv1 " + token)
                .accept(MediaType.APPLICATION_JSON).retrieve().body(JsonNode.class);
        return checked(response);
    }

    public void create(String token, String project, String service, AivenResourceKind kind, Map<String, Object> payload) {
        checked(rest.post().uri(builder -> builder.path(SERVICE + "/" + kind.path).build(project, service))
                .header(HttpHeaders.AUTHORIZATION, "aivenv1 " + token)
                .contentType(MediaType.APPLICATION_JSON).accept(MediaType.APPLICATION_JSON)
                .body(payload).retrieve().body(JsonNode.class));
    }

    public void delete(String token, String project, String service, AivenResourceKind kind, String name) {
        checked(rest.delete().uri(builder -> builder.path(SERVICE + "/" + kind.path + "/{name}")
                        .build(project, service, name))
                .header(HttpHeaders.AUTHORIZATION, "aivenv1 " + token)
                .accept(MediaType.APPLICATION_JSON).retrieve().body(JsonNode.class));
    }

    private JsonNode checked(JsonNode body) {
        // Don't return provider error details or user credentials to frontend or logs.
        if (body == null || !body.isObject() || (body.path("errors").isArray() && body.path("errors").size() > 0)) {
            throw new AivenException(AivenErrorCode.PROVIDER_REQUEST_FAILED);
        }
        return body;
    }
}
