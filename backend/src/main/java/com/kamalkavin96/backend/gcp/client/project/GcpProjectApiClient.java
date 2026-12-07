package com.kamalkavin96.backend.gcp.client.project;

import com.kamalkavin96.backend.gcp.security.GcpAuthenticationService;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.JsonNode;

import java.util.*;

@Component
public class GcpProjectApiClient {

    private final RestClient restClient;

    private final GcpAuthenticationService authenticationService;

    public GcpProjectApiClient(
        @Qualifier("gcpResourceManagerRestClient")
        RestClient restClient,
        GcpAuthenticationService authenticationService
    ) {

        this.restClient = restClient;
        this.authenticationService = authenticationService;
    }

    // Discover all accessible projects.

    public List<JsonNode> searchProjects(Long accountId) {

        return fetchProjects(
            accountId,
            "/projects:search",
            null
        );
    }

    // Discover direct children of an organization or folder.

    public List<JsonNode> listProjects(
        Long accountId,
        String parent
    ) {

        validateParent(parent);

        return fetchProjects(
            accountId,
            "/projects",
            parent
        );
    }

    private List<JsonNode> fetchProjects(
        Long accountId,
        String path,
        String parent
    ) {

        List<JsonNode> projects = new ArrayList<>();

        Set<String> seenTokens = new HashSet<>();

        String pageToken = null;

        do {

            String currentToken = pageToken;

            JsonNode response = restClient.get()

                .uri(builder -> {

                    builder.path(path)
                        .queryParam("pageSize", 100);

                    if (parent != null) {

                        builder.queryParam("parent", parent)
                            .queryParam("showDeleted", true);
                    }

                    if (currentToken != null) {

                        builder.queryParam(
                            "pageToken",
                            currentToken
                        );
                    }

                    return builder.build();
                })

                .headers(headers ->
                    headers.setBearerAuth(
                        authenticationService.getAccessToken(
                            accountId
                        )
                    )
                )

                .retrieve()
                .body(JsonNode.class);

            if (response == null || !response.isObject()) {

                throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid GCP project response"
                );
            }

            JsonNode items = response.get("projects");

            if (items != null && !items.isArray()) {

                throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Invalid GCP project collection"
                );
            }

            if (items != null) {

                items.forEach(projects::add);
            }

            pageToken = response
                .path("nextPageToken")
                .asText("");

            if (pageToken.isBlank()) {

                pageToken = null;

            } else if (!seenTokens.add(pageToken)) {

                throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Repeated GCP pagination token"
                );
            }

        } while (pageToken != null);

        return projects;
    }

    // Get latest project details.

    public JsonNode getProject(
        Long accountId,
        String projectNumber
    ) {

        validateProjectNumber(projectNumber);

        return restClient.get()

            .uri("/projects/{projectNumber}", projectNumber)

            .headers(headers ->
                headers.setBearerAuth(
                    authenticationService.getAccessToken(
                        accountId
                    )
                )
            )

            .retrieve()
            .body(JsonNode.class);
    }

    // Create project.

    public JsonNode createProject(
        Long accountId,
        Map<String, Object> request
    ) {

        return post(
            accountId,
            "/projects",
            request
        );
    }

    // Update project.

    public JsonNode updateProject(
        Long accountId,
        String projectNumber,
        Map<String, Object> request,
        String updateMask
    ) {

        validateProjectNumber(projectNumber);

        return restClient.patch()

            .uri(builder ->
                builder.path("/projects/{projectNumber}")
                    .queryParam("updateMask", updateMask)
                    .build(projectNumber)
            )

            .headers(headers ->
                headers.setBearerAuth(
                    authenticationService.getAccessToken(
                        accountId
                    )
                )
            )

            .contentType(MediaType.APPLICATION_JSON)
            .body(request)
            .retrieve()
            .body(JsonNode.class);
    }

    // Delete project.

    public JsonNode deleteProject(
        Long accountId,
        String projectNumber
    ) {

        validateProjectNumber(projectNumber);

        return restClient.delete()

            .uri("/projects/{projectNumber}", projectNumber)

            .headers(headers ->
                headers.setBearerAuth(
                    authenticationService.getAccessToken(
                        accountId
                    )
                )
            )

            .retrieve()
            .body(JsonNode.class);
    }

    // Restore project.

    public JsonNode undeleteProject(
        Long accountId,
        String projectNumber
    ) {

        validateProjectNumber(projectNumber);

        return post(
            accountId,
            "/projects/" + projectNumber + ":undelete",
            null
        );
    }

    // Move project.

    public JsonNode moveProject(
        Long accountId,
        String projectNumber,
        String destinationParent
    ) {

        validateProjectNumber(projectNumber);
        validateParent(destinationParent);

        return post(
            accountId,
            "/projects/" + projectNumber + ":move",
            Map.of(
                "destinationParent",
                destinationParent
            )
        );
    }

    // Get IAM policy.

    public JsonNode getIamPolicy(
        Long accountId,
        String projectNumber
    ) {

        validateProjectNumber(projectNumber);

        return post(
            accountId,
            "/projects/" + projectNumber + ":getIamPolicy",
            Map.of(
                "options",
                Map.of("requestedPolicyVersion", 3)
            )
        );
    }

    // Test IAM permissions.

    public JsonNode testIamPermissions(
        Long accountId,
        String projectNumber,
        List<String> permissions
    ) {

        validateProjectNumber(projectNumber);

        return post(
            accountId,
            "/projects/" + projectNumber
                + ":testIamPermissions",
            Map.of("permissions", permissions)
        );
    }

    // Get long-running operation status.

    public JsonNode getOperation(
        Long accountId,
        String operationName
    ) {

        if (
            operationName == null ||
            !operationName.matches(
                "^operations/[a-zA-Z0-9_=-]+(?:/[a-zA-Z0-9_=-]+)*$"
            )
        ) {

            throw new IllegalArgumentException(
                "Invalid GCP operation name"
            );
        }

        return restClient.get()

            .uri("/" + operationName)

            .headers(headers ->
                headers.setBearerAuth(
                    authenticationService.getAccessToken(
                        accountId
                    )
                )
            )

            .retrieve()
            .body(JsonNode.class);
    }

    private JsonNode post(
        Long accountId,
        String path,
        Map<String, Object> body
    ) {

        var request = restClient.post()

            .uri(path)

            .headers(headers ->
                headers.setBearerAuth(
                    authenticationService.getAccessToken(
                        accountId
                    )
                )
            )

            .contentType(MediaType.APPLICATION_JSON);

        if (body != null) {

            request.body(body);
        }

        return request.retrieve()
            .body(JsonNode.class);
    }

    private void validateProjectNumber(
        String projectNumber
    ) {

        if (
            projectNumber == null ||
            !projectNumber.matches("[0-9]+")
        ) {

            throw new IllegalArgumentException(
                "Invalid GCP project number"
            );
        }
    }

    private void validateParent(String parent) {

        if (
            parent == null ||
            !parent.matches(
                "^(organizations|folders)/[0-9]+$"
            )
        ) {

            throw new IllegalArgumentException(
                "Invalid GCP project parent"
            );
        }
    }
}