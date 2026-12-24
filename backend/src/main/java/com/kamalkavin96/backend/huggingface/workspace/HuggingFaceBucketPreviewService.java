package com.kamalkavin96.backend.huggingface.workspace;

import com.kamalkavin96.backend.huggingface.client.HuggingFaceBucketApiClient;
import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketFileResponseDto;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import javax.net.ssl.HttpsURLConnection;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;

import static com.kamalkavin96.backend.huggingface.workspace.HuggingFaceWorkspaceSdk.error;

/** Native bounded preview: the Hub token is never sent to the signed download host. */
@Service
public class HuggingFaceBucketPreviewService {
    private static final int MAX_TEXT = 1024 * 1024;
    private static final int MAX_PREVIEW = 8 * MAX_TEXT;
    private final Semaphore slots = new Semaphore(6);
    private final HuggingFaceBucketApiClient api;
    private final ObjectMapper mapper;

    public HuggingFaceBucketPreviewService(HuggingFaceBucketApiClient api, ObjectMapper mapper) {
        this.api = api;
        this.mapper = mapper;
    }

    public JsonNode read(String token, String owner, String bucket, String path) {
        if (!slots.tryAcquire()) throw error(429, "Other previews are running; retry shortly");
        try {
            var metadata = api.getBucketFileInfo(token, owner, bucket, path);
            if (metadata.size() == null || metadata.size() < 0 || metadata.xetHash() == null || metadata.xetHash().isBlank())
                throw error(502, "Bucket returned incomplete object metadata");
            if (metadata.mode() != null && (metadata.mode() & 0170000) == 0120000)
                throw error(415, "Symbolic link preview is not supported");
            var out = new HashMap<String, Object>();
            String version = version(metadata);
            out.put("version", version);
            out.put("size", metadata.size());
            out.put("mode", metadata.mode());
            if (metadata.size() > MAX_PREVIEW) {
                out.put("kind", "binary");
                return mapper.valueToTree(out);
            }

            URI link = URI.create(api.getBucketFileLink(token, owner, bucket, path, false));
            byte[] bytes = fetch(link);
            var latest = api.getBucketFileInfo(token, owner, bucket, path);
            if (bytes.length != metadata.size() || !version.equals(version(latest)))
                throw error(409, "File changed during preview. Reload to continue.");
            String mime = imageType(bytes);
            if (mime != null) {
                out.put("kind", "image");
                out.put("mime", mime);
                out.put("content", Base64.getEncoder().encodeToString(bytes));
            } else if (bytes.length <= MAX_TEXT) {
                try {
                    String text = StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes)).toString();
                    if (text.codePoints().anyMatch(c -> c < 32 && c != 9 && c != 10 && c != 12 && c != 13))
                        out.put("kind", "binary");
                    else { out.put("kind", "text"); out.put("content", text); }
                } catch (CharacterCodingException invalid) { out.put("kind", "binary"); }
            } else out.put("kind", "binary");
            return mapper.valueToTree(out);
        } finally { slots.release(); }
    }

    // Shared with the REST write service. Hash covers content and mode protects symlink changes.
    static String version(HuggingFaceBucketFileResponseDto f) {
        return "v2:" + f.xetHash() + ":" + f.size() + ":" + (f.mode() == null ? "-" : f.mode());
    }

    private static void validate(URI uri) {
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);
        if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getUserInfo() != null
                || (uri.getPort() != -1 && uri.getPort() != 443)
                || !(host.equals("hf.co") || host.endsWith(".hf.co")
                  || host.equals("huggingface.co") || host.endsWith(".huggingface.co")))
            throw error(502, "Unexpected Hugging Face preview redirect");
    }

    private static byte[] fetch(URI target) {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(60);
        try {
            for (int hop = 0; hop < 5; hop++) {
                validate(target);
                if (System.nanoTime() > deadline) throw error(504, "Preview timed out");
                HttpsURLConnection c = (HttpsURLConnection) target.toURL().openConnection();
                try {
                    c.setInstanceFollowRedirects(false);
                    c.setConnectTimeout(10000);
                    c.setReadTimeout(15000);
                    c.setRequestProperty("Accept-Encoding", "identity");
                    int status = c.getResponseCode();
                    if (status == 301 || status == 302 || status == 303 || status == 307 || status == 308) {
                        String location = c.getHeaderField("Location");
                        if (location == null) throw error(502, "Invalid preview redirect");
                        target = target.resolve(location);
                        continue;
                    }
                    if (status != 200) throw error(status == 429 ? 429 : 502, "Hugging Face preview download returned HTTP " + status);
                    if (c.getContentLengthLong() > MAX_PREVIEW) throw error(413, "File exceeds the preview limit");
                    try (var in = c.getInputStream(); var out = new ByteArrayOutputStream()) {
                        byte[] buffer = new byte[65536];
                        for (int n; (n = in.read(buffer)) != -1;) {
                            if (System.nanoTime() > deadline) throw error(504, "Preview timed out");
                            if (out.size() + n > MAX_PREVIEW) throw error(413, "File exceeds the preview limit");
                            out.write(buffer, 0, n);
                        }
                        return out.toByteArray();
                    }
                } finally { c.disconnect(); }
            }
            throw error(502, "Too many preview redirects");
        } catch (java.net.SocketTimeoutException e) {
            throw error(504, "Preview timed out");
        } catch (IOException | IllegalArgumentException e) {
            // Do not expose signed URLs or include them in exception causes.
            throw error(502, "Unable to read content from Hugging Face");
        }
    }

    private static boolean starts(byte[] bytes, int... signature) {
        if (bytes.length < signature.length) return false;
        for (int i = 0; i < signature.length; i++) if ((bytes[i] & 255) != signature[i]) return false;
        return true;
    }
    private static String imageType(byte[] bytes) {
        if (starts(bytes,137,80,78,71,13,10,26,10)) return "image/png";
        if (starts(bytes,255,216,255)) return "image/jpeg";
        if (starts(bytes,71,73,70,56,55,97) || starts(bytes,71,73,70,56,57,97)) return "image/gif";
        if (starts(bytes,82,73,70,70) && bytes.length >= 12
                && bytes[8]==87 && bytes[9]==69 && bytes[10]==66 && bytes[11]==80) return "image/webp";
        return null;
    }
}
