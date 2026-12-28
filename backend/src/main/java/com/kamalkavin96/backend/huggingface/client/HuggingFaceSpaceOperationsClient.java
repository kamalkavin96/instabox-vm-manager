package com.kamalkavin96.backend.huggingface.client;

import com.kamalkavin96.backend.huggingface.services.HuggingFaceSpaceAccess.Target;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.URI;
import java.net.http.*;
import java.nio.ByteBuffer;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.*;
import java.util.concurrent.Flow;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** Dedicated origin-bound client: no redirects, no provider error bodies or credentials in errors. */
@Component
public class HuggingFaceSpaceOperationsClient {
    private static final String BASE = "https://huggingface.co/api/spaces/";
    private static final int MAX_RESPONSE = 2 * 1024 * 1024;
    private final ObjectMapper mapper;
    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10)).followRedirects(HttpClient.Redirect.NEVER).build();

    public HuggingFaceSpaceOperationsClient(ObjectMapper mapper) { this.mapper = mapper; }

    private HttpRequest.Builder request(Target target, String suffix) {
        return streamRequest(target, suffix).timeout(Duration.ofSeconds(20));
    }

    private HttpRequest.Builder streamRequest(Target target, String suffix) {
        return HttpRequest.newBuilder(URI.create(BASE + target.repoId() + "/" + suffix))
                .header("Authorization", "Bearer " + target.token());
    }

    public JsonNode list(Target target, String kind) {
        try {
            var response = await(http.sendAsync(request(target, endpoint(kind))
                    .header("Accept", "application/json").GET().build(),
                    info -> new LimitedBody(MAX_RESPONSE)), 25);
            check(response.statusCode());
            JsonNode result = mapper.readTree(response.body());
            if (result == null || !result.isObject()) throw badGateway();
            return result;
        } catch (ResponseStatusException ex) { throw ex; }
        catch (Exception ex) { throw badGateway(); }
    }

    /** A transport timeout is deliberately distinct from explicit provider rejection. */
    public Mutation upsert(Target target, String kind, String key, String value) {
        try {
            String json = mapper.writeValueAsString(Map.of("key", key, "value", value));
            var response = await(http.sendAsync(request(target, endpoint(kind))
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json)).build(),
                    HttpResponse.BodyHandlers.discarding()), 25);
            int code = response.statusCode();
            if (code >= 200 && code < 300) return new Mutation("APPLIED", "Saved", false);
            if (code == 400 || code == 409 || code == 422)
                return new Mutation("FAILED", "Hugging Face rejected this entry (" + code + ")", false);
            if (code == 401 || code == 403 || code == 404 || code == 429)
                return new Mutation("FAILED", reason(code), true);
            return new Mutation("UNKNOWN", "Provider did not confirm the update (" + code + ")", true);
        } catch (Exception ex) {
            return new Mutation("UNKNOWN", "Update not confirmed; check the Space before retrying", true);
        }
    }

    public record Mutation(String status, String message, boolean stop) {}

    public CompletableFuture<HttpResponse<InputStream>> openLogs(Target target, String type, int tail) {
        if (!"build".equals(type) && !"run".equals(type)) throw new IllegalArgumentException("Invalid log type");
        return http.sendAsync(streamRequest(target, "logs/" + type + "?tail=" + tail)
                .header("Accept", "text/event-stream").GET().build(), HttpResponse.BodyHandlers.ofInputStream());
    }

    private static String endpoint(String kind) {
        return switch (kind) {
            case "VARIABLE" -> "variables";
            case "SECRET" -> "secrets";
            default -> throw new IllegalArgumentException("Invalid entry type");
        };
    }

    public static void check(int code) {
        if (code >= 200 && code < 300) return;
        HttpStatus status = switch (code) {
            case 401, 403 -> HttpStatus.FORBIDDEN;
            case 404 -> HttpStatus.NOT_FOUND;
            case 429 -> HttpStatus.TOO_MANY_REQUESTS;
            default -> HttpStatus.BAD_GATEWAY;
        };
        throw new ResponseStatusException(status, reason(code));
    }

    private static String reason(int code) {
        return switch (code) {
            case 401, 403 -> "Hugging Face token lacks access to this Space";
            case 404 -> "Hugging Face resource not found";
            case 429 -> "Hugging Face rate limit reached; retry later";
            default -> "Hugging Face request failed";
        };
    }

    private static ResponseStatusException badGateway() {
        return new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Hugging Face response unavailable");
    }

    private static <T> T await(CompletableFuture<T> future, int seconds) throws Exception {
        try { return future.get(seconds, TimeUnit.SECONDS); }
        catch (InterruptedException ex) { future.cancel(true); Thread.currentThread().interrupt(); throw ex; }
        catch (TimeoutException ex) { future.cancel(true); throw ex; }
    }

    /** Bound decoded response bytes even for chunked responses with no content length. */
    static final class LimitedBody implements HttpResponse.BodySubscriber<byte[]> {
        private final int limit;
        private final ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        private final CompletableFuture<byte[]> result = new CompletableFuture<>();
        private Flow.Subscription subscription;
        LimitedBody(int limit) { this.limit = limit; }

        @Override public CompletionStage<byte[]> getBody() { return result; }
        @Override public void onSubscribe(Flow.Subscription s) {
            if (subscription != null) { s.cancel(); return; }
            subscription = s;
            s.request(1);
        }
        @Override public void onNext(List<ByteBuffer> items) {
            for (ByteBuffer item : items) {
                if (item.remaining() > limit - buffer.size()) {
                    subscription.cancel();
                    result.completeExceptionally(new IllegalStateException("Response size limit"));
                    return;
                }
                byte[] bytes = new byte[item.remaining()];
                item.get(bytes);
                buffer.writeBytes(bytes);
            }
            subscription.request(1);
        }
        @Override public void onError(Throwable error) { result.completeExceptionally(error); }
        @Override public void onComplete() { result.complete(buffer.toByteArray()); }
    }
}
