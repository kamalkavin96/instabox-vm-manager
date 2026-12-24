package com.kamalkavin96.backend.huggingface.client;

import com.kamalkavin96.backend.huggingface.dto.request.bucket.HuggingFaceBucketCdnRegion;
import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketFileResponseDto;
import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketResponseDto;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import com.kamalkavin96.backend.huggingface.exception.HuggingFaceApiException;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
public class HuggingFaceBucketApiClient {
    private static final String BASE_URL = "https://huggingface.co";
    private static final Pattern NEXT_LINK_PATTERN =
            Pattern.compile("<([^>]+)>\\s*;[^,]*?\\brel\\s*=\\s*\"?next\"?", Pattern.CASE_INSENSITIVE);
    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    public HuggingFaceBucketApiClient(
            @Qualifier("huggingFaceRestClient")
            RestClient restClient,
            ObjectMapper objectMapper
    ) {
        this.restClient = restClient;
        this.objectMapper = objectMapper;
    }

    // --------------------------------------------------
    // Get personal buckets - raw JSON
    // --------------------------------------------------
    public List<JsonNode> getBucketsRaw(String apiKey) {
        return getBucketsRaw(apiKey, "me");
    }

    // --------------------------------------------------
    // Get namespace buckets - raw JSON
    // --------------------------------------------------
    public List<JsonNode> getBucketsRaw(String apiKey, String namespace) {
        URI uri =
                UriComponentsBuilder.fromUriString(BASE_URL)
                        .pathSegment("api", "buckets", namespace)
                        .build()
                        .encode()
                        .toUri();
        return getAllPages(apiKey, uri);
    }

    // --------------------------------------------------
    // Get personal buckets - typed DTO
    // --------------------------------------------------
    public List<HuggingFaceBucketResponseDto> getBuckets(String apiKey) {
        return getBuckets(apiKey, "me");
    }

    // --------------------------------------------------
    // Get namespace buckets - typed DTO
    // --------------------------------------------------
    public List<HuggingFaceBucketResponseDto> getBuckets(String apiKey, String namespace) {
        return getBucketsRaw(apiKey, namespace).stream()
                .map(node -> objectMapper.treeToValue(node, HuggingFaceBucketResponseDto.class))
                .toList();
    }

    // --------------------------------------------------
    // Get individual bucket details - raw JSON
    // --------------------------------------------------
    public JsonNode getBucketDetails(String apiKey, String owner, String bucketName) {
        JsonNode response =
                restClient
                        .get()
                        .uri("/api/buckets/{owner}/{bucketName}", owner, bucketName)
                        .headers(headers -> headers.setBearerAuth(apiKey))
                        .retrieve()
                        .body(JsonNode.class);
        if (response == null || !response.isObject()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid Hugging Face bucket response");
        }
        return response;
    }

    // --------------------------------------------------
    // Get individual bucket - typed DTO
    // --------------------------------------------------
    public HuggingFaceBucketResponseDto getBucket(String apiKey, String owner, String bucketName) {
        JsonNode response = getBucketDetails(apiKey, owner, bucketName);
        return objectMapper.treeToValue(response, HuggingFaceBucketResponseDto.class);
    }

    // --------------------------------------------------
    // Get bucket files and directories
    // --------------------------------------------------
    public List<HuggingFaceBucketFileResponseDto> getBucketFiles(
            String apiKey,
            String owner,
            String bucketName,
            String prefix,
            boolean recursive
    ) {
        return getBucketFiles(apiKey,owner,bucketName,prefix,recursive,Integer.MAX_VALUE);
    }

    public List<HuggingFaceBucketFileResponseDto> getBucketFiles(String apiKey,String owner,String bucketName,
            String prefix,boolean recursive,int maxEntries) {
        // HF bucket trees use an object-key prefix, not a sequence of URL segments.
        // Match huggingface_hub: quote(prefix, safe="") with a trailing slash.
        String folder = normalizeBucketPath(prefix, true);
        UriComponentsBuilder builder = UriComponentsBuilder.fromUriString(BASE_URL)
                .pathSegment("api", "buckets", "{owner}", "{bucket}", "tree");
        if (!folder.isEmpty()) {
            builder.pathSegment("{prefix}");
        }
        URI uri = builder.queryParam("recursive", recursive).encode()
                .buildAndExpand(folder.isEmpty() ? Map.of("owner", owner, "bucket", bucketName)
                        : Map.of("owner", owner, "bucket", bucketName, "prefix", folder + "/"))
                .toUri();

        return projectBucketFiles(getAllPages(apiKey, uri,maxEntries).stream()
                .map(node -> objectMapper.treeToValue(node, HuggingFaceBucketFileResponseDto.class))
                .toList(), folder, recursive);
    }

    // The Hub can collapse directory entries and repeat them across pages.
    // Always return root-relative paths and immediate children for folder browsing.
    private static List<HuggingFaceBucketFileResponseDto> projectBucketFiles(
            List<HuggingFaceBucketFileResponseDto> source, String folder, boolean recursive) {
        Map<String, HuggingFaceBucketFileResponseDto> entries = new LinkedHashMap<>();
        String parent = folder.isEmpty() ? "" : folder + "/";
        for (HuggingFaceBucketFileResponseDto entry : source) {
            if (entry.path() == null || entry.type() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid bucket file entry");
            }
            boolean directory = Set.of("directory", "folder", "dir", "tree")
                    .contains(entry.type().toLowerCase(Locale.ROOT));
            if (!directory && !"file".equalsIgnoreCase(entry.type())) {
                continue;
            }
            String path = normalizeBucketPath(entry.path(), directory);
            // Never reinterpret partial-prefix matches as children of the requested folder.
            if (!path.startsWith(parent) || path.equals(folder) || path.equals(parent)) {
                continue;
            }
            String relative = path.substring(parent.length());
            int slash = relative.indexOf('/');
            if (!recursive && slash >= 0) {
                path = parent + relative.substring(0, slash);
                directory = true;
                entries.putIfAbsent(path + "/", directoryEntry(path));
            } else if (directory) {
                entries.putIfAbsent(path + "/", directoryEntry(path));
            } else {
                entries.put(path, entry);
            }
        }
        return List.copyOf(entries.values());
    }

    private static HuggingFaceBucketFileResponseDto directoryEntry(String path) {
        return new HuggingFaceBucketFileResponseDto("directory", path, null, null, null,
                null, null, null, null);
    }

    // Do not trim whitespace, decode percent escapes, or normalize dot segments:
    // these paths are object keys, not filesystem paths.
    public static String normalizeBucketPath(String path, boolean folder) {
        String value = path == null ? "" : path;
        if (folder) {
            while (value.endsWith("/") && !value.isEmpty()) {
                value = value.substring(0, value.length() - 1);
            }
        }
        if (folder && value.isEmpty()) return "";
        if (value.isEmpty() || value.startsWith("/") || value.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 4096 || value.contains("\\")
                || value.codePoints().anyMatch(Character::isISOControl)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid bucket file path");
        }
        for (String segment : value.split("/", -1)) {
            if (segment.isEmpty() || ".".equals(segment) || "..".equals(segment)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid bucket file path");
            }
        }
        return value;
    }

    /** Exact object metadata, batched without walking the whole bucket. Missing paths are omitted. */
    public Map<String,HuggingFaceBucketFileResponseDto> getBucketFileInfos(String apiKey,String owner,String bucketName,List<String> paths) {
        Map<String,HuggingFaceBucketFileResponseDto> results=new LinkedHashMap<>();
        if(paths.size()>1000)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"At most 1000 objects per operation");
        URI uri=UriComponentsBuilder.fromUriString(BASE_URL)
                .pathSegment("api","buckets","{owner}","{bucket}","paths-info")
                .encode().buildAndExpand(Map.of("owner",owner,"bucket",bucketName)).toUri();
        for(int i=0;i<paths.size();i+=100){
            var keys=paths.subList(i,Math.min(i+100,paths.size())).stream().map(p->normalizeBucketPath(p,false)).toList();
            JsonNode response=restClient.post().uri(uri).headers(h->h.setBearerAuth(apiKey))
                    .contentType(MediaType.APPLICATION_JSON).body(Map.of("paths",keys)).retrieve().body(JsonNode.class);
            if(response==null||!response.isArray())throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Invalid bucket object metadata response");
            for(JsonNode node:response){
                String key=node.path("path").asText("");
                String type=node.path("type").asText("");
                if(!keys.contains(key))throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Unexpected bucket object metadata");
                if("file".equalsIgnoreCase(type)||(type.isEmpty()&&!node.path("xetHash").asText("").isBlank())){
                    results.put(key,objectMapper.treeToValue(node,HuggingFaceBucketFileResponseDto.class));
                }
            }
        }
        return results;
    }
    public HuggingFaceBucketFileResponseDto getBucketFileInfo(String apiKey,String owner,String bucketName,String path) {
        var file=getBucketFileInfos(apiKey,owner,bucketName,List.of(path)).get(path);
        if(file==null)throw new ResponseStatusException(HttpStatus.NOT_FOUND,"File no longer exists");
        return file;
    }

    /** Official Hub SDK uses this NDJSON batch API for server-side copy and delete. */
    public void batchBucketFiles(String apiKey,String owner,String bucketName,List<Map<String,Object>> operations){
        if(operations.isEmpty())return;
        if(operations.size()>1000)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"At most 1000 objects per operation");
        URI uri=UriComponentsBuilder.fromUriString(BASE_URL).pathSegment("api","buckets","{owner}","{bucket}","batch")
                .encode().buildAndExpand(Map.of("owner",owner,"bucket",bucketName)).toUri();
        for(int i=0;i<operations.size();i+=100){
            StringBuilder ndjson=new StringBuilder();
            for(var operation:operations.subList(i,Math.min(i+100,operations.size()))){
                ndjson.append(objectMapper.writeValueAsString(operation)).append('\n');
            }
            restClient.post().uri(uri).headers(h->h.setBearerAuth(apiKey))
                    .contentType(MediaType.parseMediaType("application/x-ndjson"))
                    .body(ndjson.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8))
                    .exchange((request,response)->{
                        int status=response.getStatusCode().value();
                        if(status!=200&&status!=422)throw new ResponseStatusException(response.getStatusCode(),
                                "Hugging Face batch failed (HTTP "+status+"). Refresh before retrying; earlier operations may have completed.");
                        JsonNode value=objectMapper.readTree(response.getBody());
                        if(value==null||!value.isObject())throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Invalid bucket batch response; refresh before retrying");
                        JsonNode failed=value.path("failed");
                        if(status==422||(!failed.isMissingNode()&&!failed.isNull()&&(!failed.isArray()||!failed.isEmpty())))
                            throw new ResponseStatusException(org.springframework.http.HttpStatusCode.valueOf(409),
                                    "Some bucket batch operations failed. Refresh to check which objects completed.");
                        return Boolean.TRUE;
                    });
        }
    }

    // Ask the Hub for a short-lived Xet bridge URL using the registered account token.
    // Do not follow the redirect or forward the bearer token to the bridge.
    public String getBucketFileLink(String apiKey, String owner, String bucketName,
                                    String path, boolean download) {
        String key = normalizeBucketPath(path, false);
        UriComponentsBuilder builder = UriComponentsBuilder.fromUriString(BASE_URL)
                .pathSegment("buckets", "{owner}", "{bucket}", "resolve", "{path}");
        if (download) builder.queryParam("download", "true");
        else builder.queryParam("noContentDisposition", "true");
        URI uri = builder.encode().buildAndExpand(Map.of("owner", owner, "bucket", bucketName, "path", key)).toUri();
        return restClient.get()
                .uri(uri)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .accept(MediaType.ALL)
                .exchange((request, response) -> {
                    var status = response.getStatusCode();
                    if (status.isError()) {
                        throw new ResponseStatusException(status, "Hugging Face could not resolve the requested file (HTTP "
                                + status.value() + ")");
                    }
                    URI location = response.getHeaders().getLocation();
                    if (!status.is3xxRedirection() || location == null) {
                        throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Hugging Face did not provide a file link");
                    }
                    URI target = uri.resolve(location);
                    String host = target.getHost() == null ? "" : target.getHost().toLowerCase(Locale.ROOT);
                    if (!"https".equalsIgnoreCase(target.getScheme()) || target.getUserInfo() != null
                            || (target.getPort() != -1 && target.getPort() != 443)
                            || !(host.equals("hf.co") || host.endsWith(".hf.co")
                              || host.equals("huggingface.co") || host.endsWith(".huggingface.co"))) {
                        throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Unexpected Hugging Face file redirect");
                    }
                    return target.toASCIIString();
                });
    }

    // --------------------------------------------------
    // Create personal bucket
    // --------------------------------------------------
    public JsonNode createBucket(String apiKey, String bucketName, boolean isPrivate) {
        return createBucket(apiKey, "me", bucketName, isPrivate, null, List.of());
    }

    // --------------------------------------------------
    // Create namespace bucket
    // --------------------------------------------------
    public JsonNode createBucket(
            String apiKey,
            String owner,
            String bucketName,
            boolean isPrivate
    ) {
        return createBucket(apiKey, owner, bucketName, isPrivate, null, List.of());
    }

    // --------------------------------------------------
    // Create namespace bucket with optional region
    // --------------------------------------------------
    public JsonNode createBucket(
            String apiKey,
            String owner,
            String bucketName,
            boolean isPrivate,
            String region
    ) {
        return createBucket(apiKey, owner, bucketName, isPrivate, region, List.of());
    }

    // --------------------------------------------------
    // Create namespace bucket with optional storage
    // region and CDN pre-warming regions
    // --------------------------------------------------
    public JsonNode createBucket(
            String apiKey,
            String owner,
            String bucketName,
            boolean isPrivate,
            String region,
            List<HuggingFaceBucketCdnRegion> cdn
    ) {
        Map<String, Object> requestBody = new HashMap<>();
        // Bucket visibility
        requestBody.put("private", isPrivate);
        // Optional primary storage region
        if (region != null && !region.isBlank()) {
            requestBody.put("region", region);
        }
        // Optional CDN pre-warming configuration
        if (cdn != null && !cdn.isEmpty()) {
            List<HuggingFaceBucketCdnRegion> cdnRegions = cdn.stream().distinct().toList();
            requestBody.put("cdn", cdnRegions);
        }
        // Create remote bucket
        JsonNode response =
                restClient
                        .post()
                        .uri("/api/buckets/{owner}/{bucketName}", owner, bucketName)
                        .headers(headers -> headers.setBearerAuth(apiKey))
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(requestBody)
                        .retrieve()
                        .body(JsonNode.class);
        // Validate remote response
        if (response == null || !response.isObject() || !response.hasNonNull("url")) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid Hugging Face create bucket response");
        }
        return response;
    }

    // --------------------------------------------------
    // Delete namespace bucket
    // --------------------------------------------------
    public void deleteBucket(String apiKey, String owner, String bucketName) {
        restClient
                .delete()
                .uri("/api/buckets/{owner}/{bucketName}", owner, bucketName)
                .headers(headers -> headers.setBearerAuth(apiKey))
                .retrieve()
                .toBodilessEntity();
    }

    // --------------------------------------------------
    // Delete bucket with optional missing bucket handling
    // --------------------------------------------------
    public void deleteBucket(
            String apiKey,
            String owner,
            String bucketName,
            boolean missingOk
    ) {
        try {
            deleteBucket(apiKey, owner, bucketName);
        } catch (HuggingFaceApiException exception) {
            if (!missingOk || exception.getStatusCode() != 404) {
                throw exception;
            }
        }
    }

    // --------------------------------------------------
    // Common pagination handler
    // --------------------------------------------------
    private List<JsonNode> getAllPages(String apiKey, URI initialUri) {
        return getAllPages(apiKey,initialUri,Integer.MAX_VALUE);
    }
    private List<JsonNode> getAllPages(String apiKey, URI initialUri,int maxEntries) {
        List<JsonNode> results = new ArrayList<>();
        Set<URI> visitedPages = new HashSet<>();
        URI nextUri = initialUri;
        while (nextUri != null) {
            validatePaginationUri(nextUri);
            if (!visitedPages.add(nextUri)) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Hugging Face pagination loop detected");
            }
            ResponseEntity<JsonNode> response =
                    restClient
                            .get()
                            .uri(nextUri)
                            .headers(headers -> headers.setBearerAuth(apiKey))
                            .retrieve()
                            .toEntity(JsonNode.class);
            JsonNode body = response.getBody();
            if (body == null || !body.isArray()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid Hugging Face list response");
            }
            for (JsonNode item : body) {
                if (!item.isObject()) {
                    throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid Hugging Face list item");
                }
                if(results.size()>=maxEntries)throw new ResponseStatusException(org.springframework.http.HttpStatusCode.valueOf(413),"Folder contains too many entries for one operation");
                results.add(item);
            }
            nextUri = getNextPage(response.getHeaders(), nextUri);
        }
        return results;
    }

    // --------------------------------------------------
    // Extract next pagination URL
    // --------------------------------------------------
    private URI getNextPage(HttpHeaders headers, URI currentUri) {
        List<String> links = headers.get("Link");
        if (links == null || links.isEmpty()) {
            return null;
        }
        for (String link : links) {
            Matcher matcher = NEXT_LINK_PATTERN.matcher(link);
            if (matcher.find()) {
                String linkTarget = matcher.group(1);
                if (linkTarget.startsWith("?")) {
                    return URI.create(currentUri.toASCIIString().split("\\?", 2)[0] + linkTarget);
                }
                return currentUri.resolve(linkTarget);
            }
        }
        return null;
    }

    // --------------------------------------------------
    // Prevent API token leakage through pagination URLs
    // --------------------------------------------------
    private void validatePaginationUri(URI uri) {
        if (!"https".equalsIgnoreCase(uri.getScheme())
                || !"huggingface.co".equalsIgnoreCase(uri.getHost())
                || uri.getUserInfo() != null
                || (uri.getPort() != -1 && uri.getPort() != 443)) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Invalid Hugging Face pagination URL");
        }
    }

    // --------------------------------------------------
    // Rename namespace bucket
    // --------------------------------------------------
    public void renameBucket(
            String apiKey,
            String owner,
            String bucketName,
            String newBucketName
    ) {
        String fromRepo = owner + "/" + bucketName;
        String toRepo = owner + "/" + newBucketName;
        Map<String, Object> requestBody =
                Map.of(
                        "fromRepo", fromRepo,
                        "toRepo", toRepo,
                        "type", "bucket");
        restClient
                .post()
                .uri("/api/repos/move")
                .headers(headers -> headers.setBearerAuth(apiKey))
                .contentType(MediaType.APPLICATION_JSON)
                .body(requestBody)
                .retrieve()
                .toBodilessEntity();
    }
}
