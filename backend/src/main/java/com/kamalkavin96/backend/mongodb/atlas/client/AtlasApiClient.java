package com.kamalkavin96.backend.mongodb.atlas.client;

import com.kamalkavin96.backend.mongodb.atlas.auth.AtlasCredentials;
import com.kamalkavin96.backend.mongodb.atlas.config.AtlasRestClientConfig;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasApiException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.client.UnknownContentTypeException;

import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class AtlasApiClient {

    private final AtlasRestClientConfig restClientConfig;
    private final AtlasRetryExecutor retryExecutor;

    // ==================================================
    // GET
    // ==================================================

    public <T> T get(
            AtlasCredentials credentials,
            String path,
            Class<T> responseType
    ) {
        return get(
                credentials,
                path,
                Map.of(),
                Map.of(),
                null,
                responseType
        );
    }

    public <T> T get(
            AtlasCredentials credentials,
            String path,
            Map<String, ?> pathVariables,
            Map<String, ?> queryParams,
            String mediaType,
            Class<T> responseType
    ) {
        return execute(
                credentials,
                HttpMethod.GET,
                path,
                pathVariables,
                queryParams,
                mediaType,
                null,
                ParameterizedTypeReference.forType(responseType)
        );
    }

    public <T> T get(
            AtlasCredentials credentials,
            String path,
            Map<String, ?> pathVariables,
            Map<String, ?> queryParams,
            String mediaType,
            ParameterizedTypeReference<T> responseType
    ) {
        return execute(
                credentials,
                HttpMethod.GET,
                path,
                pathVariables,
                queryParams,
                mediaType,
                null,
                responseType
        );
    }

    // ==================================================
    // POST
    // ==================================================

    public <T> T post(
            AtlasCredentials credentials,
            String path,
            Map<String, ?> pathVariables,
            Object requestBody,
            String mediaType,
            Class<T> responseType
    ) {
        return execute(
                credentials,
                HttpMethod.POST,
                path,
                pathVariables,
                Map.of(),
                mediaType,
                requestBody,
                ParameterizedTypeReference.forType(responseType)
        );
    }

    // ==================================================
    // PUT
    // ==================================================

    public <T> T put(
            AtlasCredentials credentials,
            String path,
            Map<String, ?> pathVariables,
            Object requestBody,
            String mediaType,
            Class<T> responseType
    ) {
        return execute(
                credentials,
                HttpMethod.PUT,
                path,
                pathVariables,
                Map.of(),
                mediaType,
                requestBody,
                ParameterizedTypeReference.forType(responseType)
        );
    }

    // ==================================================
    // PATCH
    // ==================================================

    public <T> T patch(
            AtlasCredentials credentials,
            String path,
            Map<String, ?> pathVariables,
            Object requestBody,
            String mediaType,
            Class<T> responseType
    ) {
        return execute(
                credentials,
                HttpMethod.PATCH,
                path,
                pathVariables,
                Map.of(),
                mediaType,
                requestBody,
                ParameterizedTypeReference.forType(responseType)
        );
    }

    // ==================================================
    // DELETE
    // ==================================================

    public void delete(
            AtlasCredentials credentials,
            String path,
            Map<String, ?> pathVariables,
            String mediaType
    ) {
        execute(
                credentials,
                HttpMethod.DELETE,
                path,
                pathVariables,
                Map.of(),
                mediaType,
                null,
                ParameterizedTypeReference.forType(Void.class)
        );
    }

    // ==================================================
    // COMMON EXECUTION WITH RETRY
    // ==================================================

    public <T> T execute(
            AtlasCredentials credentials,
            HttpMethod method,
            String path,
            Map<String, ?> pathVariables,
            Map<String, ?> queryParams,
            String mediaType,
            Object requestBody,
            ParameterizedTypeReference<T> responseType
    ) {
        validateRequest(
                credentials,
                method,
                path,
                responseType
        );

        ApiAttempt<T> attempt = retryExecutor.execute(
                credentials,
                method,
                () -> executeOnce(
                        credentials,
                        method,
                        path,
                        pathVariables,
                        queryParams,
                        mediaType,
                        requestBody,
                        responseType
                )
        );

        // Non-retryable errors are thrown outside the retry executor.
        if (attempt.failure() != null) {
            throw attempt.failure();
        }

        return attempt.body();
    }

    // ==================================================
    // SINGLE REQUEST EXECUTION
    // ==================================================

    private <T> ApiAttempt<T> executeOnce(
            AtlasCredentials credentials,
            HttpMethod method,
            String path,
            Map<String, ?> pathVariables,
            Map<String, ?> queryParams,
            String mediaType,
            Object requestBody,
            ParameterizedTypeReference<T> responseType
    ) {
        Map<String, ?> variables =
                pathVariables == null ? Map.of() : pathVariables;

        Map<String, ?> parameters =
                queryParams == null ? Map.of() : queryParams;

        try {
            RestClient restClient =
                    restClientConfig.createClient(credentials, mediaType);

            RestClient.RequestBodySpec request = restClient
                    .method(method)
                    .uri(uriBuilder -> {
                        uriBuilder.path(path);

                        parameters.forEach((name, value) -> {
                            if (value != null) {
                                uriBuilder.queryParam(name, value);
                            }
                        });

                        return uriBuilder.build(variables);
                    });

            if (requestBody != null) {
                request.contentType(MediaType.APPLICATION_JSON);
                request.body(requestBody);
            }

            RestClient.ResponseSpec response = request.retrieve()
                    .onStatus(
                            status -> !status.is2xxSuccessful(),
                            (httpRequest, httpResponse) -> {
                                int status =
                                        httpResponse.getStatusCode().value();

                                String retryAfter = httpResponse
                                        .getHeaders()
                                        .getFirst(HttpHeaders.RETRY_AFTER);

                                throw createApiException(status, retryAfter);
                            }
                    );

            if (Void.class.equals(responseType.getType())) {
                response.toBodilessEntity();
                return ApiAttempt.success(null);
            }

            return ApiAttempt.success(response.body(responseType));

        } catch (RestClientResponseException exception) {
            HttpHeaders headers = exception.getResponseHeaders();

            String retryAfter = headers == null
                    ? null
                    : headers.getFirst(HttpHeaders.RETRY_AFTER);

            throw createApiException(
                    exception.getStatusCode().value(),
                    retryAfter
            );

        } catch (ResourceAccessException exception) {
            log.warn(
                    "MongoDB Atlas connection failed: method={}, path={}, errorType={}",
                    method,
                    path,
                    exception.getClass().getSimpleName()
            );

            throw withCause(
                    new AtlasApiException(
                            503,
                            "Unable to connect to MongoDB Atlas"
                    ),
                    exception
            );

        } catch (HttpMessageNotReadableException | RestClientException exception) {
            if (isResponseDecodingFailure(exception)) {
                log.error(
                        "MongoDB Atlas response decoding failed: method={}, path={}, responseType={}, causeType={}",
                        method,
                        path,
                        responseType.getType().getTypeName(),
                        findRootCause(exception).getClass().getName()
                );

                AtlasApiException failure = withCause(
                        new AtlasApiException(
                                502,
                                "MongoDB Atlas returned an incompatible response format"
                        ),
                        exception
                );

                // Return instead of throwing to avoid retrying
                // a deterministic response decoding failure.
                return ApiAttempt.failed(failure);
            }

            log.error(
                    "MongoDB Atlas response processing failed: method={}, path={}, causeType={}",
                    method,
                    path,
                    findRootCause(exception).getClass().getName()
            );

            throw withCause(
                    new AtlasApiException(
                            502,
                            "Unable to process MongoDB Atlas response"
                    ),
                    exception
            );
        }
    }

    // ==================================================
    // HTTP ERROR MAPPING
    // ==================================================

    private AtlasApiException createApiException(
            int status,
            String retryAfter
    ) {
        String message = switch (status) {
            case 400 -> "MongoDB Atlas rejected the request";
            case 401 -> "MongoDB Atlas authentication failed";
            case 403 -> "MongoDB Atlas access denied";
            case 404 -> "MongoDB Atlas resource not found";
            case 405 -> "MongoDB Atlas operation is not supported";
            case 406 -> "MongoDB Atlas API media type is not supported";
            case 409 -> "MongoDB Atlas resource conflict";
            case 415 -> "MongoDB Atlas request content type is not supported";
            case 422 -> "MongoDB Atlas request validation failed";
            case 429 -> "MongoDB Atlas API rate limit exceeded";
            case 500 -> "MongoDB Atlas internal server error";
            case 502 -> "MongoDB Atlas gateway error";
            case 503 -> "MongoDB Atlas service unavailable";
            case 504 -> "MongoDB Atlas gateway timeout";
            default -> "MongoDB Atlas API request failed";
        };

        return new AtlasApiException(
                status,
                message,
                retryAfter,
                null
        );
    }

    // ==================================================
    // RESPONSE DECODING CLASSIFICATION
    // ==================================================

    private boolean isResponseDecodingFailure(Throwable exception) {
        Throwable current = exception;

        while (current != null) {
            if (current instanceof HttpMessageNotReadableException
                    || current instanceof UnknownContentTypeException) {
                return true;
            }

            if (current.getCause() == current) {
                break;
            }

            current = current.getCause();
        }

        return false;
    }

    // ==================================================
    // EXCEPTION CAUSE HANDLING
    // ==================================================

    private AtlasApiException withCause(
            AtlasApiException exception,
            Throwable cause
    ) {
        if (exception.getCause() == null) {
            try {
                exception.initCause(cause);
            } catch (IllegalStateException ignored) {
                exception.addSuppressed(cause);
            }
        }

        return exception;
    }

    private Throwable findRootCause(Throwable exception) {
        Throwable current = exception;

        while (current.getCause() != null
                && current.getCause() != current) {
            current = current.getCause();
        }

        return current;
    }

    // ==================================================
    // REQUEST VALIDATION
    // ==================================================

    private void validateRequest(
            AtlasCredentials credentials,
            HttpMethod method,
            String path,
            ParameterizedTypeReference<?> responseType
    ) {
        validatePath(path);

        if (credentials == null) {
            throw new AtlasValidationException(
                    "Atlas credentials are required"
            );
        }

        if (method == null) {
            throw new AtlasValidationException(
                    "Atlas HTTP method is required"
            );
        }

        if (responseType == null) {
            throw new AtlasValidationException(
                    "Atlas response type is required"
            );
        }
    }

    private void validatePath(String path) {
        if (path == null
                || path.isBlank()
                || !path.startsWith("/")
                || path.startsWith("//")
                || path.contains("://")
                || path.contains("..")
                || path.contains("\\")
                || path.contains("?")
                || path.contains("#")
                || path.contains("%")) {
            throw new AtlasValidationException(
                    "Invalid Atlas API request path"
            );
        }
    }

    // ==================================================
    // INTERNAL EXECUTION RESULT
    // ==================================================

    private record ApiAttempt<T>(
            T body,
            AtlasApiException failure
    ) {

        private static <T> ApiAttempt<T> success(T body) {
            return new ApiAttempt<>(body, null);
        }

        private static <T> ApiAttempt<T> failed(
                AtlasApiException exception
        ) {
            return new ApiAttempt<>(null, exception);
        }
    }
}