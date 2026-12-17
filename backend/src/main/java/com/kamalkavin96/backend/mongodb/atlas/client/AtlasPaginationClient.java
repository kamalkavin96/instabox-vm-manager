package com.kamalkavin96.backend.mongodb.atlas.client;

import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasCredentials;

import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasPaginatedResponse;

import com.kamalkavin96.backend.mongodb.atlas.config.AtlasProperties;

import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasApiException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import lombok.extern.slf4j.Slf4j;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import java.util.function.Function;

@Slf4j
@Component
public class AtlasPaginationClient {

        private static final int FIRST_PAGE = 1;

        private static final int MAX_PAGES = 1000;

        private static final int MAX_RESOURCES = 100_000;

        private static final int MAX_PAGE_SIZE = 100;

        private final AtlasApiClient apiClient;

        private final int pageSize;

        public AtlasPaginationClient(

                        AtlasApiClient apiClient,

                        AtlasProperties properties) {

                this.apiClient = apiClient;

                this.pageSize = properties.getApi().getPageSize();

                if (pageSize < 1 || pageSize > MAX_PAGE_SIZE) {

                        throw new IllegalStateException(
                                        "Atlas page size must be between 1 and 100");
                }
        }

        // ==================================================
        // FETCH ALL PAGES
        // ==================================================

        public <T> List<T> fetchAll(

                        AtlasCredentials credentials,

                        String path,

                        Map<String, ?> pathVariables,

                        Map<String, ?> queryParams,

                        String mediaType,

                        ParameterizedTypeReference<AtlasPaginatedResponse<T>> responseType,

                        Function<T, String> resourceIdExtractor) {

                if (resourceIdExtractor == null) {

                        throw new AtlasValidationException(
                                        "Atlas resource ID extractor is required");
                }

                List<T> resources = new ArrayList<>();

                Set<String> seenResourceIds = new HashSet<>();

                Long reportedTotal = null;

                for (int page = FIRST_PAGE;

                                page <= MAX_PAGES;

                                page++) {

                        Map<String, Object> parameters = createPageParameters(

                                        queryParams,

                                        page);

                        AtlasPaginatedResponse<T> response = apiClient.get(

                                        credentials,

                                        path,

                                        pathVariables,

                                        parameters,

                                        mediaType,

                                        responseType);

                        validateResponse(response);

                        List<T> results = response.results();

                        // Total Count Is Advisory

                        if (response.hasTotalCount()) {

                                if (reportedTotal != null

                                                && !reportedTotal.equals(
                                                                response.totalCount())) {

                                        log.warn(

                                                        "Atlas reported total count changed during pagination: previous={}, current={}",

                                                        reportedTotal,

                                                        response.totalCount());
                                }

                                reportedTotal = response.totalCount();
                        }

                        // Empty Page

                        if (results.isEmpty()) {

                                if (response.hasNextLink()) {

                                        throw paginationException(
                                                        "Atlas returned an empty page with a next link");
                                }

                                return completePagination(

                                                resources,

                                                reportedTotal);
                        }

                        // Collect Resources

                        for (T resource : results) {

                                if (resource == null) {

                                        throw paginationException(
                                                        "Atlas returned an invalid resource");
                                }

                                String resourceId = resourceIdExtractor.apply(resource);

                                if (resourceId == null

                                                || resourceId.isBlank()) {

                                        throw paginationException(
                                                        "Atlas returned a resource without an identifier");
                                }

                                if (!seenResourceIds.add(resourceId)) {

                                        throw paginationException(
                                                        "Duplicate resource detected during Atlas pagination");
                                }

                                resources.add(resource);

                                if (resources.size() > MAX_RESOURCES) {

                                        throw paginationException(
                                                        "Atlas pagination resource limit exceeded");
                                }
                        }

                        log.debug(

                                        "Atlas pagination: page={}, received={}, collected={}",

                                        page,

                                        results.size(),

                                        resources.size());

                        // Follow Pagination Signal

                        if (response.hasNextLink()) {

                                continue;
                        }

                        // Partial Page Without Next Link

                        if (results.size() < pageSize) {

                                return completePagination(

                                                resources,

                                                reportedTotal);
                        }

                        // A full page may have additional results.
                        // Continue even when no next link is present.
                }

                throw paginationException(
                                "Atlas pagination maximum page limit exceeded");
        }

        // ==================================================
        // COMPLETE PAGINATION
        // ==================================================

        private <T> List<T> completePagination(

                        List<T> resources,

                        Long reportedTotal) {

                if (reportedTotal != null

                                && reportedTotal != resources.size()) {

                        log.warn(

                                        "Atlas pagination count differs from reported total: collected={}, reported={}",

                                        resources.size(),

                                        reportedTotal);
                }

                return List.copyOf(resources);
        }

        // ==================================================
        // CREATE PAGE PARAMETERS
        // ==================================================

        private Map<String, Object> createPageParameters(

                        Map<String, ?> queryParams,

                        int page) {

                Map<String, Object> parameters = new HashMap<>();

                if (queryParams != null) {

                        parameters.putAll(queryParams);
                }

                parameters.put("pageNum", page);

                parameters.put("itemsPerPage", pageSize);

                parameters.put("includeCount", true);

                return parameters;
        }

        // ==================================================
        // VALIDATE RESPONSE
        // ==================================================

        private <T> void validateResponse(

                        AtlasPaginatedResponse<T> response) {

                if (response == null

                                || response.results() == null) {

                        throw paginationException(
                                        "Atlas returned an invalid pagination response");
                }

                if (response.totalCount() != null

                                && response.totalCount() < 0) {

                        throw paginationException(
                                        "Atlas returned an invalid resource count");
                }
        }

        private AtlasApiException paginationException(
                        String message) {

                return new AtlasApiException(

                                502,

                                message);
        }
}