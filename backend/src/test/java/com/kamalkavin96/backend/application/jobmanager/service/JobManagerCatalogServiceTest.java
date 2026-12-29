package com.kamalkavin96.backend.application.jobmanager.service;

import com.kamalkavin96.backend.application.jobmanager.controller.JobManagerCatalogController;
import com.kamalkavin96.backend.jobs.service.ProviderJobDefinition;
import com.kamalkavin96.backend.jobs.service.ProviderJobStore;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class JobManagerCatalogServiceTest {
    private final ProviderJobStore store = mock(ProviderJobStore.class);
    private static final Instant NOW = Instant.parse("2026-01-01T00:00:00Z");

    private static ProviderJobStore.Snapshot job(String provider, String key) {
        return new ProviderJobStore.Snapshot(provider + ":" + key, provider, key, true,
                Map.of("displayName", "Public label", "secret", "not-for-catalog"), 7L, NOW,
                "WAITING", "worker-1", NOW, NOW, NOW, NOW, null, 9L, 3, NOW);
    }

    private static ProviderJobDefinition definition(String provider, String key, boolean publicLabel) {
        var def = mock(ProviderJobDefinition.class);
        when(def.id()).thenReturn(provider + ":" + key);
        var fields = publicLabel ? List.of(new ProviderJobDefinition.Field("displayName", "Name",
                "Public label", ProviderJobDefinition.FieldType.TEXT, 1, 80)) : List.<ProviderJobDefinition.Field>of();
        when(def.definition()).thenReturn(new ProviderJobDefinition.Definition("Default name",
                "Job description", true, "custom-panel", fields));
        return def;
    }

    @Test void summarizesAllProvidersWithDeclaredPublicNameAndNoConfiguration() {
        when(store.listAll()).thenReturn(List.of(job("instabox", "auto-cycle"), job("oracle", "sync"),
                job("other", "retired")));
        var service = new JobManagerCatalogService(store, List.of(definition("instabox", "auto-cycle", true),
                definition("oracle", "sync", false)));
        var result = service.list();
        assertEquals(3, result.size());
        assertEquals("Public label", result.get(0).name());
        assertEquals("custom-panel", result.get(0).targetPanel());
        assertEquals("WAITING", result.get(0).status());
        assertEquals(9L, result.get(0).runCount());
        assertEquals("Default name", result.get(1).name());
        assertFalse(result.get(2).registered());
        assertEquals("retired", result.get(2).name());
        assertNull(result.get(2).targetPanel());
        assertFalse(result.toString().contains("not-for-catalog"));
        verify(store).listAll();
        verifyNoMoreInteractions(store);
    }

    @Test void onlyAdministratorOidcPrincipalCanReadCatalog() {
        var catalog = mock(JobManagerCatalogService.class);
        var controller = new JobManagerCatalogController(catalog);
        var token = new OidcIdToken("test-token", NOW, NOW.plusSeconds(3600), Map.of("sub", "owner"));
        var viewer = new DefaultOidcUser(List.of(new SimpleGrantedAuthority("ROLE_USER")), token);
        assertEquals(403, assertThrows(ResponseStatusException.class, () -> controller.jobs(null)).getStatusCode().value());
        assertEquals(403, assertThrows(ResponseStatusException.class, () -> controller.jobs(viewer)).getStatusCode().value());
        verifyNoInteractions(catalog);
        var admin = new DefaultOidcUser(List.of(new SimpleGrantedAuthority("ROLE_ADMIN")), token);
        when(catalog.list()).thenReturn(List.of());
        assertEquals(200, controller.jobs(admin).getStatusCode().value());
        verify(catalog).list();
    }
}
