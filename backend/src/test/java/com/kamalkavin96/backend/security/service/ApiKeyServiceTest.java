package com.kamalkavin96.backend.security.service;

import com.kamalkavin96.backend.security.config.AuthProperties;
import com.kamalkavin96.backend.security.dto.ApiKeyDtos;
import com.kamalkavin96.backend.security.repository.ApiKeyRepository;
import java.time.Instant;
import java.util.Optional;
import java.util.Set;
import com.kamalkavin96.backend.security.model.ApiKeyScope;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ApiKeyServiceTest {
    private final ApiKeyRepository repository = mock(ApiKeyRepository.class);
    private final AuthProperties properties = new AuthProperties("owner@example.com", "subject-1", "https://manager.example.com");
    private final ApiKeyService service = new ApiKeyService(repository, properties);

    @Test void generatesRandomKeysAndPersistsOnlyHash() {
        var first = service.create("subject-1", new ApiKeyDtos.Create("Job", 30, Set.of("inventory:read")));
        var second = service.create("subject-1", new ApiKeyDtos.Create("Job 2", 30, Set.of("inventory:read")));
        assertNotEquals(first.secret(), second.secret());
        assertTrue(first.secret().matches("im_live_[A-Za-z0-9_-]{43}"));
        assertEquals(first.secret().substring(0, 16), first.key().prefix());
        var hash = ArgumentCaptor.forClass(String.class);
        verify(repository).insert(eq(first.key().id()), eq("subject-1"), eq("Job"), hash.capture(),
                eq(first.key().prefix()), any(Instant.class), any(Instant.class), eq(Set.of(ApiKeyScope.INVENTORY_READ)));
        assertEquals(ApiKeyService.hash(first.secret()), hash.getValue());
        assertNotEquals(first.secret(), hash.getValue());
        assertEquals(64, hash.getValue().length());
    }

    @Test void rejectsMalformedRevokedExpiredAndWrongOwnerKeys() {
        assertTrue(service.authenticate("short").isEmpty());
        verifyNoInteractions(repository);
        String secret = "im_live_" + "A".repeat(43);
        String hash = ApiKeyService.hash(secret);
        when(repository.authenticate(hash)).thenReturn(Optional.empty());
        assertTrue(service.authenticate(secret).isEmpty());
        var id = UUID.randomUUID();
        when(repository.authenticate(hash)).thenReturn(Optional.of(new ApiKeyRepository.Credential(id, "other", "owner@example.com", Set.of(ApiKeyScope.INVENTORY_READ))));
        assertTrue(service.authenticate(secret).isEmpty());
        verify(repository, never()).touch(any());
        when(repository.authenticate(hash)).thenReturn(Optional.of(new ApiKeyRepository.Credential(id, "subject-1", "owner@example.com", Set.of(ApiKeyScope.INVENTORY_READ))));
        assertEquals("subject-1", service.authenticate(secret).orElseThrow().subject());
        verify(repository,never()).touch(any());
        service.touch(id);
        verify(repository).touch(id);
        when(repository.authenticate(hash)).thenReturn(Optional.of(new ApiKeyRepository.Credential(id,"subject-1","owner@example.com",Set.of())));
        assertTrue(service.authenticate(secret).isEmpty());
    }
    @Test void unknownEmptyAndOverlongManagementScopesAreRejected() {
        assertThrows(org.springframework.web.server.ResponseStatusException.class,()->service.create("subject-1",new ApiKeyDtos.Create("Job",30,Set.of())));
        assertThrows(org.springframework.web.server.ResponseStatusException.class,()->service.create("subject-1",new ApiKeyDtos.Create("Job",30,Set.of("admin:*"))));
        assertThrows(org.springframework.web.server.ResponseStatusException.class,()->service.create("subject-1",new ApiKeyDtos.Create("Job",90,Set.of("oracle:manage"))));
        verifyNoInteractions(repository);
    }
}
