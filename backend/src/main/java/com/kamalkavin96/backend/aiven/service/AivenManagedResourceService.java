package com.kamalkavin96.backend.aiven.service;

import com.kamalkavin96.backend.aiven.client.AivenResourceApiClient;
import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.constant.AivenResourceKind;
import com.kamalkavin96.backend.aiven.dto.request.AivenResourceCreateRequest;
import com.kamalkavin96.backend.aiven.dto.request.AivenResourceDeleteRequest;
import com.kamalkavin96.backend.aiven.dto.response.AivenManagedResourceResponse;
import com.kamalkavin96.backend.aiven.entity.AivenServiceEntity;
import com.kamalkavin96.backend.aiven.exception.AivenException;
import com.kamalkavin96.backend.aiven.repository.AivenServiceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;

import java.util.*;

@Service
@RequiredArgsConstructor
public class AivenManagedResourceService {
    private final AivenServiceRepository repository;
    private final AivenOrganizationAccountResolver accountResolver;
    private final AivenAccountTokenService tokenService;
    private final AivenResourceApiClient api;

    private record Context(AivenServiceEntity entity, String token, AivenResourceKind kind) {
        @Override public String toString() { return "AivenResourceContext[" + kind + "]"; }
    }

    private Context context(UUID id, String rawKind) {
        AivenResourceKind kind = AivenResourceKind.parse(rawKind);
        AivenServiceEntity entity = repository.findById(id)
                .orElseThrow(() -> new AivenException(AivenErrorCode.SERVICE_NOT_FOUND));
        if (!kind.supports(entity.getServiceType())) throw invalid();
        String org = entity.getOrganizationId();
        String account = accountResolver.resolveAccount(org);
        return new Context(entity, tokenService.getTokenForOrganization(account, org), kind);
    }

    public List<AivenManagedResourceResponse> list(UUID id, String kind) {
        return list(context(id, kind));
    }

    private List<AivenManagedResourceResponse> list(Context ctx) {
        var result = new TreeMap<String, AivenManagedResourceResponse>();
        String after = null;
        // Database endpoint is paginated; other current endpoints return a single list.
        for (int page = 0; page < 40; page++) {
            var body = api.list(ctx.token(), ctx.entity().getProjectId(), ctx.entity().getServiceName(), ctx.kind(), after);
            JsonNode rows = (ctx.kind() == AivenResourceKind.USERS ? body.path("service") : body)
                    .path(ctx.kind().listKey);
            if (!rows.isArray()) throw providerFailure();
            String last = null;
            for (JsonNode row : rows) {
                String name = text(row.path(ctx.kind().nameKey));
                if (name == null || name.isBlank()) throw providerFailure();
                last = name;
                Map<String, String> details = new LinkedHashMap<>();
                for (String key : ctx.kind().fields) {
                    String value = text(row.path(key));
                    if (value != null) details.put(key, value);
                }
                // Service users may be primary/admin/system even when named differently.
                String userType = details.getOrDefault("type", "").toLowerCase(Locale.ROOT);
                boolean protectedUser = ctx.kind() == AivenResourceKind.USERS
                        && Set.of("primary", "admin", "system", "superuser").contains(userType);
                result.put(name, new AivenManagedResourceResponse(name,
                        !ctx.kind().protectedName(name) && !protectedUser, details));
            }
            String next = text(body.path("next"));
            if (ctx.kind() != AivenResourceKind.DATABASES || next == null || next.isBlank()) {
                return List.copyOf(result.values());
            }
            if (last == null || last.equals(after)) throw providerFailure();
            // The API's after parameter is the previous page's last database name.
            after = last;
        }
        throw providerFailure(); // Never silently return a partial list.
    }

    public void create(UUID id, String kind, AivenResourceCreateRequest request) {
        Context ctx = context(id, kind);
        var payload = createPayload(ctx.kind(), request);
        if (list(ctx).stream().anyMatch(row -> row.name().equals(request.name()))) {
            throw new AivenException(AivenErrorCode.DATABASE_CONFLICT);
        }
        api.create(ctx.token(), ctx.entity().getProjectId(), ctx.entity().getServiceName(), ctx.kind(), payload);
    }

    public void delete(UUID id, String kind, AivenResourceDeleteRequest request) {
        Context ctx = context(id, kind);
        if (request == null || !ctx.kind().validName(request.name())
                || ctx.kind().protectedName(request.name()) || !request.name().equals(request.confirmName())) throw invalid();
        var row = list(ctx).stream().filter(item -> item.name().equals(request.name())).findFirst()
                .orElseThrow(AivenManagedResourceService::invalid);
        if (!row.deletable()) throw invalid();
        api.delete(ctx.token(), ctx.entity().getProjectId(), ctx.entity().getServiceName(), ctx.kind(), request.name());
    }

    static Map<String, Object> createPayload(AivenResourceKind kind, AivenResourceCreateRequest request) {
        if (request == null || !kind.canCreate || !kind.validName(request.name()) || kind.protectedName(request.name()))
            throw invalid();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put(kind.createKey, request.name());
        if (kind == AivenResourceKind.TOPICS) {
            if (request.partitions() == null || request.partitions() < 1 || request.partitions() > 1_000_000
                    || request.replication() == null || request.replication() < 1 || request.replication() > 100
                    || (request.retentionHours() != null && request.retentionHours() < 1)
                    || (request.cleanupPolicy() != null && !Set.of("delete", "compact").contains(request.cleanupPolicy())))
                throw invalid();
            body.put("partitions", request.partitions());
            body.put("replication", request.replication());
            Map<String, Object> config = new LinkedHashMap<>();
            if (request.retentionHours() != null) config.put("retention_ms", request.retentionHours().longValue() * 3_600_000L);
            if (request.cleanupPolicy() != null) config.put("cleanup_policy", request.cleanupPolicy());
            if (!config.isEmpty()) body.put("config", config);
        } else if (request.partitions() != null || request.replication() != null
                || request.retentionHours() != null || request.cleanupPolicy() != null) throw invalid();
        return body;
    }

    private static String text(JsonNode node) {
        return node != null && (node.isTextual() || node.isNumber() || node.isBoolean()) ? node.asText() : null;
    }
    private static AivenException invalid() { return new AivenException(AivenErrorCode.INVALID_REQUEST); }
    private static AivenException providerFailure() { return new AivenException(AivenErrorCode.PROVIDER_REQUEST_FAILED); }
}
