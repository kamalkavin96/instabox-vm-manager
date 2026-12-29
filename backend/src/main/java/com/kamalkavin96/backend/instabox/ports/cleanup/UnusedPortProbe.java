package com.kamalkavin96.backend.instabox.ports.cleanup;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.net.*;
import java.net.http.*;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.Flow;
import java.util.stream.Collectors;

/** Read only the public HTTPS provider root. Never follow redirects, send cookies or API keys. */
@Component
public class UnusedPortProbe {
    public record Result(String outcome, Integer status, String message) {
        public boolean candidate() { return "CANDIDATE".equals(outcome); }
    }

    private static final int LIMIT = 32768;
    private final Set<String> suffixes;
    private final HttpClient client = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(3))
            .followRedirects(HttpClient.Redirect.NEVER)
            .proxy(ProxySelector.of(null))
            .build();

    public UnusedPortProbe(@Value("${instabox.port-cleanup.allowed-host-suffixes:${INSTABOX_PORT_CLEANUP_HOST_SUFFIXES:instabox.tech}}") String configured) {
        suffixes = Arrays.stream(configured.split(",")).map(s -> s.strip().toLowerCase(Locale.ROOT))
                .filter(s -> s.matches("[a-z0-9-]+(?:\\.[a-z0-9-]+)+"))
                .collect(Collectors.toUnmodifiableSet());
    }

    public Result check(PortCleanupPolicy.Identity identity) {
        URI url = PortCleanupPolicy.validatedUrl(identity, suffixes);
        if (url == null) return new Result("SKIPPED", null,
                "Not an eligible public HTTPS provider URL, reserved port, or missing identity.");
        CompletableFuture<HttpResponse<Capture>> request = null;
        try {
            var addresses = InetAddress.getAllByName(url.getHost());
            if (addresses.length == 0 || Arrays.stream(addresses).anyMatch(a -> !PortCleanupPolicy.publicAddress(a)))
                return new Result("SKIPPED", null, "Provider hostname did not resolve only to public addresses.");
            var httpRequest = HttpRequest.newBuilder(url)
                    .timeout(Duration.ofSeconds(8)).header("Accept", "text/html, text/plain, application/json")
                    .header("Accept-Encoding", "identity").header("Cache-Control", "no-cache, no-store")
                    .header("Pragma", "no-cache").GET().build();
            request = client.sendAsync(httpRequest, info -> new BoundedBody(info.statusCode() == 502 ? LIMIT : 0));
            var response = request.get(9, TimeUnit.SECONDS);
            int code = response.statusCode();
            if (code != 502) return new Result("KEEP", code, "Response is not 502; retained.");
            var body = response.body();
            if (body.truncated()) return new Result("KEEP", code, "502 body exceeds the safety limit; retained.");
            if (PortCleanupPolicy.matchesEmpty(code, new String(body.bytes(), StandardCharsets.UTF_8), identity.portNumber()))
                return new Result("CANDIDATE", code, "Nothing is listening on this port in the sandbox. Start an HTTP server on port " + identity.portNumber() + ".");
            return new Result("KEEP", code, "502 does not match the exact empty-port message; retained.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return new Result("ERROR", null, "Probe interrupted; retained.");
        } catch (Exception e) {
            return new Result("ERROR", null, "Probe failed or timed out; retained.");
        } finally {
            if (request != null && !request.isDone()) request.cancel(true);
        }
    }

    private record Capture(byte[] bytes, boolean truncated) {}
    /** Limits response bytes and cancels as soon as the limit is exceeded. */
    private static final class BoundedBody implements HttpResponse.BodySubscriber<Capture> {
        private final int max;
        private final ByteArrayOutputStream data = new ByteArrayOutputStream();
        private final CompletableFuture<Capture> body = new CompletableFuture<>();
        private Flow.Subscription subscription;
        BoundedBody(int max) { this.max = max; }
        @Override public CompletionStage<Capture> getBody() { return body; }
        @Override public void onSubscribe(Flow.Subscription s) {
            subscription = s;
            if (max == 0) { body.complete(new Capture(new byte[0], false)); s.cancel(); }
            else s.request(1);
        }
        @Override public void onNext(List<ByteBuffer> buffers) {
            if (body.isDone()) return;
            for (var buffer : buffers) {
                int keep = Math.min(buffer.remaining(), max-data.size());
                if (keep > 0) {
                    byte[] bytes = new byte[keep]; buffer.get(bytes); data.writeBytes(bytes);
                }
                if (buffer.hasRemaining()) { body.complete(new Capture(data.toByteArray(), true)); subscription.cancel(); return; }
            }
            subscription.request(1);
        }
        @Override public void onError(Throwable error) { body.completeExceptionally(error); }
        @Override public void onComplete() { body.complete(new Capture(data.toByteArray(), false)); }
    }
}
