package com.kamalkavin96.backend.aiven.service;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.constant.AivenServiceType;
import com.kamalkavin96.backend.aiven.dto.response.AivenConnectionDetailsResponse;
import com.kamalkavin96.backend.aiven.dto.response.AivenConnectionDetailsResponse.Field;
import com.kamalkavin96.backend.aiven.dto.response.AivenConnectionDetailsResponse.Section;
import com.kamalkavin96.backend.aiven.dto.response.AivenConnectionRevealResponse;
import com.kamalkavin96.backend.aiven.entity.*;
import com.kamalkavin96.backend.aiven.exception.AivenException;
import com.kamalkavin96.backend.aiven.repository.*;
import com.kamalkavin96.backend.aiven.security.AivenEncryptionService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AivenConnectionDetailsService {

    private final AivenServiceRepository services;
    private final AivenPostgreSqlServiceRepository postgres;
    private final AivenMySqlServiceRepository mysql;
    private final AivenKafkaServiceRepository kafka;
    private final AivenOpenSearchServiceRepository opensearch;
    private final AivenValkeyServiceRepository valkey;
    private final AivenEncryptionService encryption;

    // Internal fields are constructed from a strict allowlist, never arbitrary entity properties or raw JSON.
    private record Entry(String key, String label, String publicValue, String encryptedValue, boolean sensitive) {
        boolean available() { return present(sensitive ? encryptedValue : publicValue); }
        Field metadata() { return new Field(key, label, sensitive ? null : publicValue, sensitive, available()); }
        @Override public String toString() { return "ConnectionEntry[" + key + "]"; }
    }
    private record Group(String title, List<Entry> entries) {}
    private record Snapshot(String type, Instant syncedAt, boolean detailsAvailable, List<Group> groups) {}

    public AivenConnectionDetailsResponse getDetails(UUID id) {
        Snapshot snapshot = load(id);
        List<Section> sections = snapshot.groups().stream()
                .map(group -> new Section(group.title(), group.entries().stream().map(Entry::metadata).toList()))
                .toList();
        return new AivenConnectionDetailsResponse(id, snapshot.type(), snapshot.syncedAt(), snapshot.detailsAvailable(), sections);
    }

    public AivenConnectionRevealResponse reveal(UUID id, String key) {
        if (!present(key)) throw new AivenException(AivenErrorCode.INVALID_REQUEST);
        Entry entry = load(id).groups().stream().flatMap(group -> group.entries().stream())
                .filter(field -> field.sensitive() && key.equals(field.key()) && field.available())
                .findFirst().orElseThrow(() -> new AivenException(AivenErrorCode.INVALID_REQUEST));
        try {
            String value = encryption.decrypt(entry.encryptedValue());
            if (!present(value)) throw new AivenException(AivenErrorCode.INVALID_REQUEST);
            return new AivenConnectionRevealResponse(key, value);
        } catch (IllegalArgumentException | IllegalStateException ex) {
            // Avoid accidental disclosure via exception details/logging.
            throw new AivenException(AivenErrorCode.INTERNAL_ERROR);
        }
    }

    private Snapshot load(UUID id) {
        AivenServiceEntity common = services.findById(id)
                .orElseThrow(() -> new AivenException(AivenErrorCode.SERVICE_NOT_FOUND));
        String project = common.getProjectId();
        String name = common.getServiceName();
        String type = AivenServiceType.normalize(common.getServiceType());
        Optional<? extends AivenServiceConnectionConfig> found = switch (type) {
            case AivenServiceType.POSTGRESQL -> postgres.findByProjectIdAndServiceName(project, name);
            case AivenServiceType.MYSQL -> mysql.findByProjectIdAndServiceName(project, name);
            case AivenServiceType.KAFKA -> kafka.findByProjectIdAndServiceName(project, name);
            case AivenServiceType.OPENSEARCH -> opensearch.findByProjectIdAndServiceName(project, name);
            case AivenServiceType.VALKEY, AivenServiceType.REDIS -> valkey.findByProjectIdAndServiceName(project, name);
            default -> Optional.empty();
        };
        // Never use a type-specific record whose organization no longer matches the common service.
        AivenServiceConnectionConfig config = found
                .filter(row -> Objects.equals(common.getOrganizationId(), row.getOrganizationId())
                        && Objects.equals(project, row.getProjectId())
                        && Objects.equals(name, row.getServiceName())
                        && (type.equals(AivenServiceType.normalize(row.getServiceType()))
                        || AivenServiceType.isValkey(type) && AivenServiceType.isValkey(row.getServiceType())))
                .orElse(null);
        List<Group> groups = new ArrayList<>();
        String host = config != null && present(config.getHost()) ? config.getHost() : common.getHost();
        Integer port = config != null && config.getPort() != null ? config.getPort() : common.getPort();
        groups.add(group("Connection",
                publicField("host", "Host", host),
                publicField("port", "Port", port),
                publicField("endpoint", "Endpoint", endpoint(host, port)),
                publicField("username", "Username", config == null ? null : config.getUsername()),
                secret("password", "Password", config == null ? null : config.getEncryptedPassword()),
                secret("serviceUri", "Service URI", config == null ? null : config.getEncryptedServiceUri())));
        if (config == null) return new Snapshot(type, common.getSyncedAt(), false, groups);

        groups.add(group("TLS / SSL",
                publicField("sslEnabled", "TLS / SSL", config.getSslEnabled() == null ? null : config.getSslEnabled() ? "Enabled" : "Disabled"),
                publicField("sslMode", "SSL mode", config.getSslMode()),
                publicField("caCertificate", "CA certificate (PEM)", certificate(config.getCaCertificate())),
                publicField("clientCertificate", "Client certificate (PEM)", certificate(config.getClientCertificate())),
                secret("clientPrivateKey", "Client private key (PEM)", config.getEncryptedClientPrivateKey())));
        switch (config) {
            case AivenPostgreSqlServiceEntity pg -> {
                groups.add(group("PostgreSQL",
                        publicField("database", "Database", pg.getDatabaseName()),
                        publicField("jdbcUrl", "JDBC URL", pg.getJdbcUrl())));
                optionalEndpoint(groups, "PgBouncer", "pgbouncer", pg.getPgbouncerHost(), pg.getPgbouncerPort());
                optionalEndpoint(groups, "Read replica", "readReplica", pg.getReadReplicaHost(), pg.getReadReplicaPort());
                optionalEndpoint(groups, "Replica", "replica", pg.getReplicaHost(), pg.getReplicaPort());
            }
            case AivenMySqlServiceEntity my -> {
                groups.add(group("MySQL",
                        publicField("database", "Database", my.getDatabaseName()),
                        publicField("jdbcUrl", "JDBC URL", my.getJdbcUrl())));
                optionalEndpoint(groups, "MySQL X Protocol", "mysqlx", my.getMysqlXHost(), my.getMysqlXPort());
                optionalEndpoint(groups, "Replica", "replica", my.getReplicaHost(), my.getReplicaPort());
            }
            case AivenKafkaServiceEntity k -> {
                groups.add(group("Kafka",
                        publicField("bootstrapServers", "Bootstrap servers", k.getBootstrapServers()),
                        publicField("securityProtocol", "Security protocol", k.getSecurityProtocol())));
                if (Boolean.TRUE.equals(k.getCertificateAuthenticationEnabled()) || present(k.getCertificateBootstrapServers())) {
                    groups.add(group("Kafka certificate authentication",
                            publicField("certificateBootstrap", "Bootstrap servers", k.getCertificateBootstrapServers()),
                            publicField("certificateProtocol", "Security protocol", "SSL")));
                }
                if (Boolean.TRUE.equals(k.getSaslAuthenticationEnabled()) || present(k.getSaslBootstrapServers())) {
                    groups.add(group("Kafka SASL authentication",
                            publicField("saslBootstrap", "Bootstrap servers", k.getSaslBootstrapServers()),
                            publicField("saslProtocol", "Security protocol", "SASL_SSL"),
                            publicField("saslMechanism", "SASL mechanism", k.getSaslMechanism()),
                            publicField("saslUsername", "SASL username", k.getSaslUsername()),
                            secret("saslPassword", "SASL password", k.getEncryptedSaslPassword())));
                }
                optionalHttp(groups, "Kafka REST", "kafkaRest", k.getKafkaRestEnabled(), k.getKafkaRestUrl(),
                        k.getKafkaRestUsername(), k.getEncryptedKafkaRestPassword());
                optionalHttp(groups, "Schema Registry", "schemaRegistry", k.getSchemaRegistryEnabled(), k.getSchemaRegistryUrl(),
                        k.getSchemaRegistryUsername(), k.getEncryptedSchemaRegistryPassword());
                optionalHttp(groups, "Kafka Connect", "kafkaConnect", k.getKafkaConnectEnabled(), k.getKafkaConnectUrl(),
                        k.getKafkaConnectUsername(), k.getEncryptedKafkaConnectPassword());
            }
            case AivenOpenSearchServiceEntity os -> {
                groups.add(group("OpenSearch",
                        publicField("apiUrl", "API URL", os.getApiUrl()),
                        publicField("protocol", "Protocol", os.getProtocol())));
                optionalHttp(groups, "OpenSearch Dashboards", "dashboards", null, os.getDashboardsUrl(),
                        os.getDashboardsUsername(), os.getEncryptedDashboardsPassword());
            }
            case AivenValkeyServiceEntity vk -> {
                groups.add(group("Valkey / Redis",
                        publicField("databaseIndex", "Database index", vk.getDatabaseIndex()),
                        publicField("databaseCount", "Configured database count", vk.getDatabaseCount()),
                        publicField("cluster", "Cluster mode", vk.getClusterEnabled())));
                optionalEndpoint(groups, "Replica", "replica", vk.getReplicaHost(), vk.getReplicaPort());
                if (present(vk.getSentinelHost()) || vk.getSentinelPort() != null) {
                    groups.add(group("Sentinel",
                            publicField("sentinelHost", "Host", vk.getSentinelHost()),
                            publicField("sentinelPort", "Port", vk.getSentinelPort()),
                            publicField("sentinelMaster", "Master name", vk.getSentinelMasterName())));
                }
            }
            default -> { }
        }

        return new Snapshot(type, config.getSyncedAt(), true, groups);
    }

    private static boolean present(String value) { return value != null && !value.isBlank(); }
    private static Entry publicField(String key, String label, Object value) {
        String text = value == null ? null : value.toString();
        return new Entry(key, label, present(text) ? text : null, null, false);
    }
    private static Entry secret(String key, String label, String encrypted) {
        return new Entry(key, label, null, encrypted, true);
    }
    private static Group group(String title, Entry... fields) { return new Group(title, List.of(fields)); }
    private static String endpoint(String host, Integer port) {
        if (!present(host) || port == null) return null;
        return (host.contains(":") && !host.startsWith("[") ? "[" + host + "]" : host) + ":" + port;
    }
    private static String certificate(String pem) {
        // Public certificate material only; refuse unexpected key blocks.
        return present(pem) && pem.stripLeading().startsWith("-----BEGIN CERTIFICATE-----")
                && !pem.contains("PRIVATE KEY") ? pem : null;
    }
    private static void optionalEndpoint(List<Group> groups, String title, String key, String host, Integer port) {
        if (present(host) || port != null) groups.add(group(title,
                publicField(key + "Host", "Host", host),
                publicField(key + "Port", "Port", port),
                publicField(key + "Endpoint", "Endpoint", endpoint(host, port))));
    }
    private static void optionalHttp(List<Group> groups, String title, String key, Boolean enabled, String url, String user, String password) {
        if (Boolean.TRUE.equals(enabled) || present(url)) groups.add(group(title,
                publicField(key + "Url", "URL", url),
                publicField(key + "Username", "Username", user),
                secret(key + "Password", "Password", password)));
    }
}
