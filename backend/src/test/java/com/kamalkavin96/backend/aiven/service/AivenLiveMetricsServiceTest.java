package com.kamalkavin96.backend.aiven.service;

import com.kamalkavin96.backend.aiven.client.AivenLiveMetricsApiClient;
import com.kamalkavin96.backend.aiven.entity.AivenServiceEntity;
import com.kamalkavin96.backend.aiven.exception.AivenException;
import com.kamalkavin96.backend.aiven.repository.AivenServiceRepository;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;
import java.util.Optional;
import java.util.UUID;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AivenLiveMetricsServiceTest {
    private final UUID id = UUID.randomUUID();
    private final AivenServiceRepository repo = mock(AivenServiceRepository.class);
    private final AivenOrganizationAccountResolver resolver = mock(AivenOrganizationAccountResolver.class);
    private final AivenAccountTokenService tokens = mock(AivenAccountTokenService.class);
    private final AivenLiveMetricsApiClient api = mock(AivenLiveMetricsApiClient.class);
    private final AivenLiveMetricsService service = new AivenLiveMetricsService(repo, resolver, tokens, api);

    @Test void invalidPeriodRejectedBeforeProviderCall() {
        assertThrows(AivenException.class, () -> service.read(id, "invalid"));
        verifyNoInteractions(repo, api);
    }
    @Test void readOnlyFetchUsesStoredServiceIdentityAndOrganizationMapping() {
        var entity = new AivenServiceEntity();
        entity.setOrganizationId("org");
        entity.setProjectId("project");
        entity.setServiceName("test-db");
        entity.setServiceType("pg");
        when(repo.findById(id)).thenReturn(Optional.of(entity));
        when(resolver.resolveAccount("org")).thenReturn("account");
        when(tokens.getTokenForOrganization("account", "org")).thenReturn("test-token");
        when(api.fetch("test-token", "project", "test-db", "hour")).thenReturn(JsonMapper.builder().build().readTree("{}"));
        assertEquals("hour", service.read(id, "hour").period());
        verify(api).fetch("test-token", "project", "test-db", "hour");
        verifyNoMoreInteractions(api);
    }
}
