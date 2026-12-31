package com.kamalkavin96.backend.aiven.service;

import com.kamalkavin96.backend.aiven.client.AivenResourceApiClient;
import com.kamalkavin96.backend.aiven.constant.AivenResourceKind;
import com.kamalkavin96.backend.aiven.dto.request.AivenResourceCreateRequest;
import com.kamalkavin96.backend.aiven.dto.request.AivenResourceDeleteRequest;
import com.kamalkavin96.backend.aiven.entity.AivenServiceEntity;
import com.kamalkavin96.backend.aiven.exception.AivenException;
import com.kamalkavin96.backend.aiven.repository.AivenServiceRepository;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AivenManagedResourceServiceTest {
    private final UUID id = UUID.randomUUID();
    private final AivenServiceRepository repository = mock(AivenServiceRepository.class);
    private final AivenOrganizationAccountResolver resolver = mock(AivenOrganizationAccountResolver.class);
    private final AivenAccountTokenService tokens = mock(AivenAccountTokenService.class);
    private final AivenResourceApiClient api = mock(AivenResourceApiClient.class);
    private final AivenManagedResourceService service = new AivenManagedResourceService(repository, resolver, tokens, api);

    private void setup(String type) {
        var entity = new AivenServiceEntity();
        entity.setOrganizationId("org");
        entity.setProjectId("project");
        entity.setServiceName("demo");
        entity.setServiceType(type);
        when(repository.findById(id)).thenReturn(Optional.of(entity));
        when(resolver.resolveAccount("org")).thenReturn("account");
        when(tokens.getTokenForOrganization("account", "org")).thenReturn("dummy-token");
    }

    @Test void databasePaginationAndProtectedResources() {
        setup("pg");
        var mapper = JsonMapper.builder().build();
        when(api.list("dummy-token", "project", "demo", AivenResourceKind.DATABASES, null))
                .thenReturn(mapper.readTree("{\"databases\":[{\"database_name\":\"defaultdb\"}],\"next\":\"defaultdb\"}"));
        when(api.list("dummy-token", "project", "demo", AivenResourceKind.DATABASES, "defaultdb"))
                .thenReturn(mapper.readTree("{\"databases\":[{\"database_name\":\"testdb\"}]}"));
        var rows = service.list(id, "databases");
        assertEquals(2, rows.size());
        assertFalse(rows.getFirst().deletable());
        assertTrue(rows.getLast().deletable());
    }

    @Test void validatesProviderNameAndConfirmationBeforeDeletion() {
        setup("pg");
        assertThrows(AivenException.class, () -> service.delete(id, "databases", new AivenResourceDeleteRequest("defaultdb", "defaultdb")));
        assertThrows(AivenException.class, () -> service.delete(id, "databases", new AivenResourceDeleteRequest("analytics", "wrong")));
        assertThrows(AivenException.class, () -> service.delete(id, "databases", new AivenResourceDeleteRequest("*", "*")));
        assertThrows(AivenException.class, () -> service.list(id, "topics"));
        verifyNoInteractions(api);
    }

    @Test void deletesOnlyExactResourceFromFreshList() {
        setup("kafka");
        when(api.list("dummy-token", "project", "demo", AivenResourceKind.TOPICS, null))
                .thenReturn(JsonMapper.builder().build().readTree("{\"topics\":[{\"topic_name\":\"orders\",\"partitions\":3}]}"));
        service.delete(id, "topics", new AivenResourceDeleteRequest("orders", "orders"));
        verify(api).delete("dummy-token", "project", "demo", AivenResourceKind.TOPICS, "orders");
    }

    @Test void userListDoesNotReturnProviderCredentials() {
        setup("valkey");
        when(api.list("dummy-token", "project", "demo", AivenResourceKind.USERS, null))
                .thenReturn(JsonMapper.builder().build().readTree("{\"service\":{\"users\":[{\"username\":\"worker\",\"type\":\"regular\",\"password\":\"do-not-return\"},{\"username\":\"special\",\"type\":\"primary\"}]}}"));
        var rows = service.list(id, "users");
        assertFalse(rows.toString().contains("do-not-return"));
        assertFalse(rows.getFirst().deletable());
    }

    @Test void payloadContainsOnlyDocumentedFields() {
        assertEquals(Map.of("database", "analytics"), AivenManagedResourceService.createPayload(
                AivenResourceKind.DATABASES, new AivenResourceCreateRequest("analytics", null, null, null, null)));
        var topic = AivenManagedResourceService.createPayload(AivenResourceKind.TOPICS,
                new AivenResourceCreateRequest("orders", 3, 2, 24, "delete"));
        assertEquals("orders", topic.get("topic_name"));
        assertEquals(Map.of("retention_ms", 86_400_000L, "cleanup_policy", "delete"), topic.get("config"));
        assertThrows(AivenException.class, () -> AivenManagedResourceService.createPayload(AivenResourceKind.TOPICS,
                new AivenResourceCreateRequest("orders", 0, 1, null, null)));
        assertThrows(AivenException.class, () -> AivenManagedResourceService.createPayload(AivenResourceKind.INDEXES,
                new AivenResourceCreateRequest("logs", null, null, null, null)));
    }
}
