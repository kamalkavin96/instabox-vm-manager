package com.kamalkavin96.backend.huggingface.services;

import com.kamalkavin96.backend.huggingface.client.HuggingFaceSpaceOperationsClient;
import com.kamalkavin96.backend.huggingface.client.HuggingFaceSpaceOperationsClient.Mutation;
import com.kamalkavin96.backend.huggingface.entity.HuggingFaceAccountEntity;
import com.kamalkavin96.backend.huggingface.entity.HuggingFaceSpaceEntity;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceAccountRepository;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceSpaceRepository;
import com.kamalkavin96.backend.huggingface.services.HuggingFaceSpaceAccess.Target;
import com.kamalkavin96.backend.huggingface.services.HuggingFaceSpaceEnvironmentService.Entry;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class HuggingFaceSpaceEnvironmentTest {
    private final JsonMapper mapper = JsonMapper.builder().build();
    private final HuggingFaceSpaceOperationsClient client = mock(HuggingFaceSpaceOperationsClient.class);
    private final HuggingFaceSpaceEnvironmentService service = new HuggingFaceSpaceEnvironmentService(client, mapper);
    private final Target target = new Target("owner/demo", "token-not-for-output");

    @Test void validatesEntireBatchBeforeMutation() {
        assertThrows(ResponseStatusException.class, () -> service.upsert(target, List.of(
                new Entry("VARIABLE", "VALID", "value"), new Entry("SECRET", "bad-name", "private"))));
        assertThrows(ResponseStatusException.class, () -> service.upsert(target, List.of(
                new Entry("VARIABLE", "SAME_KEY", "public"), new Entry("SECRET", "SAME_KEY", "private"))));
        assertThrows(ResponseStatusException.class, () -> service.upsert(target, List.of(
                new Entry("SECRET", "LARGE", "a".repeat(16385)))));
        verifyNoInteractions(client);
    }

    @Test void parsesAndRedactsResultsIncludingPartialSuccess() {
        var entries = service.parse("""
                {"entries":[{"kind":"VARIABLE","key":"MODE","value":"prod"},
                {"kind":"SECRET","key":"TOKEN","value":"private-test-value"},
                {"kind":"SECRET","key":"NEXT","value":"other"}]}
                """.getBytes(StandardCharsets.UTF_8));
        when(client.upsert(target, "VARIABLE", "MODE", "prod")).thenReturn(new Mutation("APPLIED", "Saved", false));
        when(client.upsert(target, "SECRET", "TOKEN", "private-test-value")).thenReturn(new Mutation("UNKNOWN", "Update not confirmed", true));
        var result = service.upsert(target, entries);
        assertEquals(List.of("APPLIED", "UNKNOWN", "NOT_ATTEMPTED"), result.results().stream().map(r -> r.status()).toList());
        assertFalse(mapper.writeValueAsString(result).contains("private-test-value"));
        assertFalse(entries.toString().contains("private-test-value"));
        assertFalse(target.toString().contains("token-not-for-output"));
        verify(client, never()).upsert(target, "SECRET", "NEXT", "other");
    }

    @Test void responseExcludesSecretValuesEvenIfProviderIncludesOne() {
        when(client.list(target, "VARIABLE")).thenReturn(mapper.readTree("{\"MODE\":{\"value\":\"production\"}}"));
        when(client.list(target, "SECRET")).thenReturn(mapper.readTree("{\"TOKEN\":{\"value\":\"do-not-return\",\"description\":\"private\"}}"));
        var result = service.list(target);
        assertEquals("production", result.variables().getFirst().value());
        assertEquals("TOKEN", result.secrets().getFirst().key());
        assertFalse(mapper.writeValueAsString(result).contains("do-not-return"));
        assertFalse(mapper.writeValueAsString(result).contains("private"));
    }

    @Test void rejectsCrossAccountAndUnsafePaths() {
        var accounts = mock(HuggingFaceAccountRepository.class);
        var spaces = mock(HuggingFaceSpaceRepository.class);
        var account = new HuggingFaceAccountEntity();
        account.setName("owner");
        account.setApiKey("test-token");
        when(accounts.findByAccountId("a")).thenReturn(Optional.of(account));
        when(spaces.findByAccountIdAndSpaceId("a", "owner/demo")).thenReturn(Optional.of(new HuggingFaceSpaceEntity()));
        var access = new HuggingFaceSpaceAccess(accounts, spaces);
        assertEquals("owner/demo", access.resolve("a", "owner", "demo").repoId());
        assertThrows(ResponseStatusException.class, () -> access.resolve("a", "another", "demo"));
        assertThrows(ResponseStatusException.class, () -> access.resolve("a", "owner", "../bad"));
        assertThrows(ResponseStatusException.class, () -> access.resolve("a", "owner", "missing"));
    }
}
