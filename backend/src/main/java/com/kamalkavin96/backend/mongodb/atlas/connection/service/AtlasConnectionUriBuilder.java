package com.kamalkavin96.backend.mongodb.atlas.connection.service;

import com.kamalkavin96.backend.mongodb.atlas.connection.dto.AtlasMongoConnectionConfiguration;
import com.kamalkavin96.backend.mongodb.atlas.connection.enums.AtlasConnectionType;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Builds an externally usable URI from the validated, decrypted saved profile.
 * Never log the input or returned string.
 */
public final class AtlasConnectionUriBuilder {
    private AtlasConnectionUriBuilder() {}

    public static String build(AtlasMongoConnectionConfiguration cfg, String uriDatabase, String embeddedAuthSource) {
        boolean hostPort = cfg.connectionType() == AtlasConnectionType.HOST_PORT;
        String raw = hostPort
                ? "mongodb://" + cfg.host() + ":" + (cfg.port() == null ? 27017 : cfg.port())
                : cfg.connectionString();

        int separator = raw.indexOf("://") + 3;
        String scheme = raw.substring(0, separator);
        String rest = raw.substring(separator);
        int q = rest.indexOf('?');
        String query = q < 0 ? "" : rest.substring(q + 1);
        String hostAndPath = q < 0 ? rest : rest.substring(0, q);

        int slash = hostAndPath.indexOf('/');
        String authority = slash < 0 ? hostAndPath : hostAndPath.substring(0, slash);
        String originalDb = slash < 0 ? "" : hostAndPath.substring(slash + 1);
        String path = text(cfg.databaseName()) ? encode(cfg.databaseName()) : originalDb;
        int at = authority.lastIndexOf('@');
        String hosts = at < 0 ? authority : authority.substring(at + 1);

        List<String> options = new ArrayList<>();
        for (String option : query.split("[&;]")) {
            if (!option.isBlank()) options.add(option);
        }

        String credentials = switch (cfg.authType()) {
            case NONE -> "";
            case URI_EMBEDDED -> {
                if (at < 0) throw new IllegalArgumentException("Embedded credentials are required");
                // The original URI already contains percent-encoded credentials.
                if (text(embeddedAuthSource)) put(options, "authSource", embeddedAuthSource);
                yield authority.substring(0, at + 1);
            }
            case USERNAME_PASSWORD -> {
                // Match the Java client factory's authentication-database precedence.
                String source = text(cfg.authDatabase()) ? cfg.authDatabase()
                        : text(uriDatabase) ? uriDatabase : "admin";
                put(options, "authSource", source);
                // The factory uses MongoCredential.createCredential for separate credentials.
                remove(options, "authMechanism");
                yield encode(cfg.username()) + ":" + encode(cfg.password()) + "@";
            }
            default -> throw new IllegalArgumentException("Unsupported authentication type");
        };

        // Match saved profile settings, preserving other existing URI options.
        remove(options, "ssl");
        put(options, "tls", Boolean.toString(cfg.tlsEnabled()));
        if (text(cfg.replicaSet())) put(options, "replicaSet", cfg.replicaSet());

        return scheme + credentials + hosts + "/" + path
                + (options.isEmpty() ? "" : "?" + String.join("&", options));
    }

    private static boolean text(String value) {
        return value != null && !value.isBlank();
    }

    private static void put(List<String> options, String name, String value) {
        remove(options, name);
        options.add(name + "=" + encode(value));
    }

    private static void remove(List<String> options, String name) {
        options.removeIf(option -> {
            int equal = option.indexOf('=');
            return (equal < 0 ? option : option.substring(0, equal))
                    .toLowerCase(Locale.ROOT).equals(name.toLowerCase(Locale.ROOT));
        });
    }

    // RFC 3986 percent encoding; no double encoding of embedded URI credentials.
    static String encode(String value) {
        if (value == null) throw new IllegalArgumentException("Required connection value is missing");
        StringBuilder out = new StringBuilder();
        String hex = "0123456789ABCDEF";
        for (byte item : value.getBytes(StandardCharsets.UTF_8)) {
            int b = item & 0xff;
            if (b >= 'A' && b <= 'Z' || b >= 'a' && b <= 'z'
                    || b >= '0' && b <= '9' || b == '-' || b == '.' || b == '_' || b == '~') {
                out.append((char)b);
            } else {
                out.append('%').append(hex.charAt(b >> 4)).append(hex.charAt(b & 15));
            }
        }
        return out.toString();
    }
}
