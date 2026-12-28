package com.kamalkavin96.backend.security.config;

import com.kamalkavin96.backend.security.model.ApiKeyScope;
import jakarta.servlet.http.HttpServletRequest;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpMethod;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.stereotype.Component;

/**
 * Deny by default. The Spring MVC-compatible path matcher runs after Spring
 * Security's strict HTTP firewall. Read access is an explicit list of reviewed
 * collection responses, not a generic GET rule (GET can expose secrets).
 */
@Component
public class ApiKeyScopePolicy {
    private final Map<ApiKeyScope,List<RequestMatcher>> rules = new EnumMap<>(ApiKeyScope.class);

    public ApiKeyScopePolicy() {
        var paths = PathPatternRequestMatcher.withDefaults();
        var inventoryPaths = List.of(
                "/api/v1/instabox/organizations",
                "/api/v1/cloudflare/zones",
                "/api/v1/huggingface/spaces",
                "/api/v1/tailscale/devices"
        );
        rules.put(ApiKeyScope.INVENTORY_READ, inventoryPaths.stream()
                .flatMap(path -> java.util.stream.Stream.of(paths.matcher(HttpMethod.GET,path),
                        paths.matcher(HttpMethod.HEAD,path)))
                .map(RequestMatcher.class::cast).toList());
        manage(ApiKeyScope.INSTABOX_MANAGE, "/api/v1/instabox/**", "/api/v1/machines/**");
        manage(ApiKeyScope.SSH_MANAGE, "/api/v1/ssh/**");
        manage(ApiKeyScope.ORACLE_MANAGE, "/api/v1/oracle/**");
        manage(ApiKeyScope.CLOUDFLARE_MANAGE, "/api/v1/cloudflare/**");
        manage(ApiKeyScope.HUGGINGFACE_MANAGE, "/api/v1/huggingface/**");
        manage(ApiKeyScope.AWS_MANAGE, "/api/v1/aws/**");
        manage(ApiKeyScope.GCP_MANAGE, "/api/v1/gcp/**");
        manage(ApiKeyScope.AIVEN_MANAGE, "/api/v1/aiven/**");
        manage(ApiKeyScope.MONGODB_MANAGE, "/api/v1/mongodb/atlas/**");
        manage(ApiKeyScope.RENDER_MANAGE, "/api/v1/render/**");
        manage(ApiKeyScope.VERCEL_MANAGE, "/api/v1/vercel/**");
        manage(ApiKeyScope.AZURE_MANAGE, "/api/v1/azure/**");
        manage(ApiKeyScope.AMPLIFY_MANAGE, "/api/v1/amplify/**");
        manage(ApiKeyScope.KOYEB_MANAGE, "/api/v1/koyeb/**");
        manage(ApiKeyScope.TAILSCALE_MANAGE, "/api/v1/tailscale/**");
        manage(ApiKeyScope.TOOLS_MANAGE, "/api/v1/tools/**");
    }

    private void manage(ApiKeyScope scope, String... paths) {
        rules.put(scope, java.util.Arrays.stream(paths)
                .map(path -> PathPatternRequestMatcher.withDefaults().matcher(path))
                .map(RequestMatcher.class::cast).toList());
    }

    public boolean allows(HttpServletRequest request, Set<ApiKeyScope> scopes) {
        if (!Set.of("GET", "HEAD", "POST", "PUT", "PATCH", "DELETE").contains(request.getMethod())) return false;
        return scopes.stream().flatMap(scope -> rules.getOrDefault(scope, List.of()).stream())
                .anyMatch(matcher -> matcher.matches(request));
    }

    public boolean oracleWorkspace(HttpServletRequest request, Set<ApiKeyScope> scopes) {
        return scopes.contains(ApiKeyScope.ORACLE_MANAGE)
                && rules.get(ApiKeyScope.ORACLE_MANAGE).stream().anyMatch(matcher -> matcher.matches(request));
    }
}
