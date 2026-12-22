package com.kamalkavin96.backend.mongodb.atlas.explorer;

import com.kamalkavin96.backend.mongodb.atlas.account.repository.AtlasAccountRepository;
import com.kamalkavin96.backend.mongodb.atlas.common.AtlasConstants;
import com.kamalkavin96.backend.mongodb.atlas.connection.client.AtlasMongoClientFactory;
import com.kamalkavin96.backend.mongodb.atlas.connection.repository.AtlasClusterConnectionRepository;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasValidationException;
import com.mongodb.client.MongoIterable;
import org.bson.RawBsonDocument;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping(AtlasConstants.API_BASE_PATH + "/clusters/{clusterId}/explorer")
public class AtlasExplorerController {
    private final AtlasAccountRepository accounts;
    private final AtlasClusterConnectionRepository profiles;
    private final AtlasMongoClientFactory clients;
    private final String connectionId;
    private final String key;

    public AtlasExplorerController(AtlasAccountRepository accounts, AtlasClusterConnectionRepository profiles,
            AtlasMongoClientFactory clients,
            @Value("${mongodb.atlas.explorer.connection-id:}") String connectionId,
            @Value("${mongodb.atlas.explorer.key:}") String key) {
        this.accounts = accounts;
        this.profiles = profiles;
        this.clients = clients;
        this.connectionId = connectionId;
        this.key = key;
    }

    public record Selection(UUID connectionId, String database, String collection, int page, Boolean indexes) {}
    public record Page(List<String> items, boolean more) {}

    @PostMapping
    public ResponseEntity<Page> browse(@PathVariable UUID clusterId, @RequestBody Selection request,
            @RequestHeader(value = "X-Atlas-Explorer-Key", defaultValue = "") String supplied) {
        if (key.isBlank() || key.length() < 32 || !connectionId.equals(String.valueOf(request.connectionId()))
                || !MessageDigest.isEqual(key.getBytes(StandardCharsets.UTF_8), supplied.getBytes(StandardCharsets.UTF_8))) {
            throw denied();
        }
        var profile = profiles.findByIdAndClusterId(request.connectionId(), clusterId).orElseThrow(this::denied);
        if (accounts.findById(profile.getAccountId()).filter(a -> a.isEnabled()).isEmpty()) throw denied();
        if (request.connectionId() == null || request.page() < 0 || request.page() > 100 || !allowed(request.database())
                || !allowed(request.collection()) || (request.database() == null && request.collection() != null)) {
            throw new AtlasValidationException("Invalid explorer selection");
        }
        try (var client = clients.createClient(profile.getId())) {
            Page page;
            if (request.database() == null) {
                page = names(client.listDatabaseNames());
            } else {
                var database = client.getDatabase(request.database());
                if (request.collection() == null) {
                    page = names(database.listCollectionNames());
                } else if (Boolean.TRUE.equals(request.indexes())) {
                    var indexes = database.getCollection(request.collection()).listIndexes(RawBsonDocument.class);
                    page = preview(indexes, 100, false);
                } else {
                    var documents = database.getCollection(request.collection(), RawBsonDocument.class)
                            .find().sort(new org.bson.Document("_id", 1)).skip(request.page() * 10)
                            .limit(11).maxTime(5, TimeUnit.SECONDS);
                    page = preview(documents, 10, request.page() < 100);
                }
            }
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(page);
        } catch (RuntimeException failure) {
            throw new AtlasException("EXPLORER_FAILED", "Cannot read selection. Check connection and read permissions.",
                    HttpStatus.BAD_GATEWAY);
        }
    }

    private Page preview(MongoIterable<RawBsonDocument> documents, int limit, boolean pageable) {
        List<String> items = new ArrayList<>();
        try (var cursor = documents.iterator()) {
            while (items.size() < limit && cursor.hasNext()) {
                var doc = cursor.next();
                items.add(doc.getByteBuffer().remaining() > 32768 ? "[Document exceeds 32 KiB]" : doc.toJson());
            }
            return new Page(items, pageable && cursor.hasNext());
        }
    }

    private static boolean allowed(String name) {
        return name == null || (!name.isBlank() && !Set.of("admin", "local", "config").contains(name)
                && !name.startsWith("system.") && !name.contains("$") && name.indexOf(0) < 0);
    }

    private Page names(MongoIterable<String> names) {
        List<String> items = new ArrayList<>();
        try (var cursor = names.iterator()) {
            while (cursor.hasNext()) {
                String name = cursor.next();
                if (!allowed(name)) continue;
                if (items.size() == 200) return new Page(items, true);
                items.add(name);
            }
        }
        return new Page(items, false);
    }

    private AtlasException denied() {
        return new AtlasException("EXPLORER_DENIED", "Explorer unavailable for this profile or key", HttpStatus.FORBIDDEN);
    }
}
