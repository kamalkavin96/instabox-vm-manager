package com.kamalkavin96.backend.instabox.client;

import com.kamalkavin96.backend.instabox.properties.InstaboxApiProperties;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.UUID;

/** Isolated, bounded client: never retries writes, follows redirects or logs payloads. */
@Component
public class InstaboxSecretsApiClient {
    private final RestClient client;
    private final ObjectMapper mapper;
    private final boolean trustedBase;

    public InstaboxSecretsApiClient(InstaboxApiProperties properties, ObjectMapper mapper) {
        this.mapper = mapper;
        String base = properties.getBaseUrl().replaceAll("/+$", "");
        URI uri = URI.create(base);
        trustedBase = "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null
                && uri.getUserInfo() == null && uri.getQuery() == null && uri.getFragment() == null;
        var http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10))
                .followRedirects(HttpClient.Redirect.NEVER).build();
        var factory = new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(Duration.ofSeconds(45));
        client = RestClient.builder().baseUrl(base).requestFactory(factory)
                .defaultHeader("Accept", "application/json").build();
    }

    public JsonNode list(String org, String key) {
        return request(HttpMethod.GET, "/orgs/{id}/secrets", key, null, false, org);
    }

    public void put(String org, String name, String key, Object body) {
        request(HttpMethod.PUT, "/orgs/{id}/secrets/{name}", key, body, false, org, name);
    }

    public void importSecrets(String org, String key, Object body) {
        request(HttpMethod.POST, "/orgs/{id}/secrets/import", key, body, true, org);
    }

    public void delete(String org, String name, String key) {
        request(HttpMethod.DELETE, "/orgs/{id}/secrets/{name}", key, null, false, org, name);
    }

    public JsonNode machine(String id, String key) {
        return request(HttpMethod.GET, "/machines/{id}/secrets", key, null, false, id);
    }

    public JsonNode select(String id, String key, Object body) {
        return request(HttpMethod.PATCH, "/machines/{id}/secrets", key, body, false, id);
    }

    public JsonNode refresh(String id, String key) {
        return request(HttpMethod.POST, "/machines/{id}/secrets", key, null, false, id);
    }

    private JsonNode request(HttpMethod method, String path, String key, Object body,
                             boolean idempotency, Object... variables) {
        if (!trustedBase) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "Instabox Secrets require a trusted HTTPS API base URL");
        try {
            var spec = client.method(method).uri(path, variables).header("X-API-Key", key);
            if (idempotency) spec.header("Idempotency-Key", UUID.randomUUID().toString());
            if (body != null) spec.contentType(MediaType.APPLICATION_JSON).body(body);
            if (method == HttpMethod.PUT || method == HttpMethod.DELETE
                    || (method == HttpMethod.POST && idempotency)) {
                var response = spec.retrieve().toBodilessEntity();
                if (!response.getStatusCode().is2xxSuccessful())
                    throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Unexpected Instabox Secrets response");
                return null;
            }
            var response = spec.retrieve().toEntity(JsonNode.class);
            if (!response.getStatusCode().is2xxSuccessful())
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Unexpected Instabox Secrets response");
            return response.getBody();
        } catch (RestClientResponseException e) {
            // The upstream body may contain sensitive input. Extract only a machine error code.
            String code = "";
            try {
                var error = mapper.readTree(e.getResponseBodyAsString()).path("error").path("code").asText("");
                if (error.matches("[a-z][a-z0-9_]{0,63}")) code = error;
            } catch (RuntimeException ignored) { }
            int status = e.getStatusCode().value();
            String message = switch (status) {
                case 400, 422 -> "Instabox rejected the secret or selection. Check its name, delivery, hosts, references and quota.";
                case 401 -> "The stored organization API key is invalid or expired.";
                case 403 -> "The key lacks permission. Secret writes require workspace:admin; machine selections require machines:write.";
                case 404 -> "The resource or Secrets feature is unavailable for this organization.";
                case 409 -> "Instabox reports a conflict. Check the current machine and secret state before retrying.";
                case 429 -> "Instabox rate or quota limit reached. Wait before trying again.";
                default -> "Instabox could not complete this Secrets request.";
            };
            if (!code.isEmpty()) message += " (" + code + ")";
            throw new ResponseStatusException(status >= 400 && status < 500
                    ? e.getStatusCode() : HttpStatus.BAD_GATEWAY, message);
        } catch (RestClientException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Instabox Secrets request failed or timed out. For writes, refresh metadata before retrying.");
        }
    }
}
