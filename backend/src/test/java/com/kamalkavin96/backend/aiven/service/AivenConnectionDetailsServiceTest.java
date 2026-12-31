package com.kamalkavin96.backend.aiven.service;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.dto.response.AivenConnectionDetailsResponse;
import com.kamalkavin96.backend.aiven.entity.*;
import com.kamalkavin96.backend.aiven.exception.AivenException;
import com.kamalkavin96.backend.aiven.repository.*;
import com.kamalkavin96.backend.aiven.security.AivenEncryptionService;
import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AivenConnectionDetailsServiceTest {
    private final AivenServiceRepository common = mock(AivenServiceRepository.class);
    private final AivenPostgreSqlServiceRepository pg = mock(AivenPostgreSqlServiceRepository.class);
    private final AivenMySqlServiceRepository my = mock(AivenMySqlServiceRepository.class);
    private final AivenKafkaServiceRepository kafka = mock(AivenKafkaServiceRepository.class);
    private final AivenOpenSearchServiceRepository os = mock(AivenOpenSearchServiceRepository.class);
    private final AivenValkeyServiceRepository valkey = mock(AivenValkeyServiceRepository.class);
    private final AivenEncryptionService encryption = mock(AivenEncryptionService.class);
    private final AivenConnectionDetailsService service = new AivenConnectionDetailsService(common, pg, my, kafka, os, valkey, encryption);
    private final UUID id = UUID.randomUUID();

    private void setup(String type, AivenServiceConnectionConfig row) {
        var entity = new AivenServiceEntity();
        entity.setOrganizationId("org");
        entity.setProjectId("project");
        entity.setServiceName("system-test");
        entity.setServiceType(type);
        entity.setHost("database.example");
        entity.setPort(12345);
        when(common.findById(id)).thenReturn(Optional.of(entity));
        row.setOrganizationId("org");
        row.setProjectId("project");
        row.setServiceName("system-test");
        row.setServiceType(type);
        row.setUsername("test-user");
        row.setEncryptedPassword("cipher-password");
        row.setEncryptedServiceUri("cipher-uri");
        row.setEncryptedClientPrivateKey("cipher-key");
    }

    private AivenConnectionDetailsResponse.Field find(AivenConnectionDetailsResponse details, String key) {
        return details.sections().stream().flatMap(group -> group.fields().stream())
                .filter(field -> key.equals(field.key())).findFirst().orElseThrow();
    }

    @Test void postgresMetadataNeverDecryptsOrExposesSecrets() {
        var row = new AivenPostgreSqlServiceEntity();
        setup("pg", row);
        row.setDatabaseName("test-db");
        row.setJdbcUrl("jdbc:postgresql://database.example:12345/test-db");
        when(pg.findByProjectIdAndServiceName("project", "system-test")).thenReturn(Optional.of(row));
        var result = service.getDetails(id);
        assertEquals("test-db", find(result, "database").value());
        assertEquals("test-user", find(result, "username").value());
        for (String key : new String[]{"password", "serviceUri", "clientPrivateKey"}) {
            var field = find(result, key);
            assertTrue(field.sensitive());
            assertTrue(field.available());
            assertNull(field.value());
        }
        verifyNoInteractions(encryption);
        assertFalse(result.toString().contains("cipher-"));
    }

    @Test void revealDecryptsOnlyTheSelectedAllowlistedCredential() {
        var row = new AivenPostgreSqlServiceEntity();
        setup("pg", row);
        when(pg.findByProjectIdAndServiceName("project", "system-test")).thenReturn(Optional.of(row));
        when(encryption.decrypt("cipher-password")).thenReturn("dummy-secret");
        var result = service.reveal(id, "password");
        assertEquals("dummy-secret", result.value());
        assertFalse(result.toString().contains("dummy-secret"));
        verify(encryption).decrypt("cipher-password");
        verifyNoMoreInteractions(encryption);
        assertEquals(AivenErrorCode.INVALID_REQUEST,
                assertThrows(AivenException.class, () -> service.reveal(id, "encryptedRawServiceDetails")).getErrorCode());
        assertThrows(AivenException.class, () -> service.reveal(id, "host"));
        verifyNoMoreInteractions(encryption);
    }

    @Test void mismatchedOrganizationNeverRevealsStaleRecord() {
        var row = new AivenPostgreSqlServiceEntity();
        setup("pg", row);
        row.setOrganizationId("other-org");
        when(pg.findByProjectIdAndServiceName("project", "system-test")).thenReturn(Optional.of(row));
        assertFalse(service.getDetails(id).connectionDetailsAvailable());
        assertFalse(find(service.getDetails(id), "password").available());
        assertThrows(AivenException.class, () -> service.reveal(id, "password"));
        verifyNoInteractions(encryption);
    }

    @Test void kafkaShowsSaslAndSchemaRegistryOnlyWhenPresent() {
        var row = new AivenKafkaServiceEntity();
        setup("kafka", row);
        row.setSaslAuthenticationEnabled(true);
        row.setSaslBootstrapServers("kafka.example:12346");
        row.setSaslUsername("sasl-user");
        row.setEncryptedSaslPassword("cipher-sasl");
        row.setSchemaRegistryEnabled(true);
        row.setSchemaRegistryUrl("https://registry.example:12347");
        row.setEncryptedSchemaRegistryPassword("cipher-registry");
        when(kafka.findByProjectIdAndServiceName("project", "system-test")).thenReturn(Optional.of(row));
        var result = service.getDetails(id);
        assertEquals("SASL_SSL", find(result, "saslProtocol").value());
        assertEquals("https://registry.example:12347", find(result, "schemaRegistryUrl").value());
        assertNull(find(result, "schemaRegistryPassword").value());
        assertTrue(find(result, "schemaRegistryPassword").available());
        assertFalse(result.sections().stream().anyMatch(group -> group.title().equals("Kafka REST")));
        verifyNoInteractions(encryption);
    }

    @Test void missingServiceReturnsNotFound() {
        when(common.findById(id)).thenReturn(Optional.empty());
        assertEquals(AivenErrorCode.SERVICE_NOT_FOUND,
                assertThrows(AivenException.class, () -> service.getDetails(id)).getErrorCode());
    }
}
