package com.kamalkavin96.backend.aiven.constant;

import java.util.List;
import java.util.Locale;
import java.util.Set;

public enum AivenResourceKind {
    DATABASES("db", "databases", "database_name", "database", true,
            Set.of("pg", "mysql"), List.of()),
    TOPICS("topic", "topics", "topic_name", "topic_name", true,
            Set.of("kafka"), List.of("partitions", "replication", "state", "cleanup_policy", "retention_hours")),
    INDEXES("index", "indexes", "index_name", "index_name", false,
            Set.of("opensearch"), List.of("health", "status", "docs", "size", "number_of_shards", "number_of_replicas")),
    USERS("user", "users", "username", "username", true,
            Set.of("pg", "mysql", "kafka", "opensearch", "valkey", "redis"), List.of("type"));

    public final String path, listKey, nameKey, createKey;
    public final boolean canCreate;
    public final Set<String> serviceTypes;
    public final List<String> fields;

    AivenResourceKind(String path, String listKey, String nameKey, String createKey,
                      boolean canCreate, Set<String> serviceTypes, List<String> fields) {
        this.path = path;
        this.listKey = listKey;
        this.nameKey = nameKey;
        this.createKey = createKey;
        this.canCreate = canCreate;
        this.serviceTypes = serviceTypes;
        this.fields = fields;
    }

    public boolean supports(String serviceType) {
        return serviceTypes.contains(AivenServiceType.normalize(serviceType));
    }

    public static AivenResourceKind parse(String key) {
        return valueOf(key.toUpperCase(Locale.ROOT));
    }

    // Deliberately conservative: exact names only, no slash, comma, wildcard or traversal.
    public boolean validName(String name) {
        if (name == null || name.equals(".") || name.equals("..")) return false;
        return switch (this) {
            case DATABASES -> name.matches("[A-Za-z0-9_][A-Za-z0-9_-]{0,39}");
            case TOPICS -> name.matches("[A-Za-z0-9._-]{1,249}");
            case INDEXES -> name.matches("[a-z0-9][a-z0-9._-]{0,254}");
            case USERS -> name.matches("[A-Za-z0-9_][A-Za-z0-9_-]{0,63}");
        };
    }

    public boolean protectedName(String name) {
        if (!validName(name)) return true;
        String n = name.toLowerCase(Locale.ROOT);
        return n.startsWith("aiven") || n.startsWith("avn") || switch (this) {
            case DATABASES -> Set.of("defaultdb", "postgres", "template0", "template1",
                    "mysql", "sys", "information_schema", "performance_schema").contains(n) || n.startsWith("pg_");
            case TOPICS -> n.startsWith("_") || n.startsWith(".") || n.startsWith("connect-")
                    || n.startsWith("connect_") || n.equals("schemas");
            case INDEXES -> n.startsWith(".") || n.startsWith("_") || n.equals("all");
            case USERS -> Set.of("default", "root", "postgres", "admin", "mysql.sys",
                    "mysql.session", "mysql.infoschema").contains(n) || n.startsWith("pg_") || n.startsWith("mysql");
        };
    }
}
