package com.kamalkavin96.backend.security.config;

import com.kamalkavin96.backend.security.model.ApiKeyScope;
import jakarta.servlet.http.HttpServletRequest;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpMethod;
import org.springframework.http.server.PathContainer;
import org.springframework.web.util.pattern.PathPattern;
import org.springframework.web.util.pattern.PathPatternParser;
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
    private static final Set<String> API_METHODS=Set.of("GET", "HEAD", "POST", "PUT", "PATCH", "DELETE");
    private record Rule(RequestMatcher request, PathPattern pattern, Set<String> methods) {
        boolean documents(String method, PathContainer path) {
            return methods.contains(method) && pattern.matches(path);
        }
    }
    private static final List<Rule> OWNER_ONLY_AIVEN_CONNECTION = List.of(
            rule(null, "/api/v1/aiven/services/{id}/connection"),
            rule(null, "/api/v1/aiven/services/{id}/connection/**"));
    private final Map<ApiKeyScope,List<Rule>> rules = new EnumMap<>(ApiKeyScope.class);

    public ApiKeyScopePolicy() {
        var inventoryPaths = List.of(
                "/api/v1/instabox/organizations",
                "/api/v1/cloudflare/zones",
                "/api/v1/huggingface/spaces",
                "/api/v1/tailscale/devices"
        );
        rules.put(ApiKeyScope.INVENTORY_READ, inventoryPaths.stream()
                .flatMap(path -> java.util.stream.Stream.of(rule(HttpMethod.GET,path),
                        rule(HttpMethod.HEAD,path))).toList());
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

    private static Rule rule(HttpMethod method, String path) {
        var matcher = PathPatternRequestMatcher.withDefaults();
        return new Rule(method == null ? matcher.matcher(path) : matcher.matcher(method,path),
                PathPatternParser.defaultInstance.parse(path),
                method == null ? API_METHODS : Set.of(method.name()));
    }

    private void manage(ApiKeyScope scope, String... paths) {
        rules.put(scope, java.util.Arrays.stream(paths).map(path -> rule(null,path)).toList());
    }

    public boolean allows(HttpServletRequest request, Set<ApiKeyScope> scopes) {
        if (!API_METHODS.contains(request.getMethod())) return false;
        if (OWNER_ONLY_AIVEN_CONNECTION.stream().anyMatch(rule -> rule.request().matches(request))) return false;
        return scopes.stream().flatMap(scope -> rules.getOrDefault(scope, List.of()).stream())
                .anyMatch(rule -> rule.request().matches(request));
    }

    // HostingController binds the same route to amplify and koyeb. Springdoc may
    // omit the original path-variable regex in the generated specification.
    private static final List<String> HOSTING_TEMPLATES = List.of("/api/v1/{provider}", "/api/v1/{provider:amplify|koyeb}");
    static boolean hostingTemplate(String path) {
        return HOSTING_TEMPLATES.stream().anyMatch(prefix -> path.equals(prefix) || path.startsWith(prefix+"/"));
    }

    /** Documentation only: show the existing scope alternatives for a generated OpenAPI path. */
    public List<String> documentedScopes(String method,String operationPath) {
        if (!API_METHODS.contains(method) || !operationPath.startsWith("/api/")
                || operationPath.equals("/api/v1/auth") || operationPath.startsWith("/api/v1/auth/")
                || operationPath.startsWith("/api/v1/render/webhook-receiver/")) return List.of();
        if (hostingTemplate(operationPath)) {
            String prefix=HOSTING_TEMPLATES.stream().filter(p -> operationPath.equals(p) || operationPath.startsWith(p+"/"))
                    .findFirst().orElseThrow();
            String suffix=operationPath.substring(prefix.length());
            return java.util.stream.Stream.of("amplify","koyeb")
                    .flatMap(provider -> documentedScopes(method,"/api/v1/"+provider+suffix).stream())
                    .distinct().sorted().toList();
        }
        var path=PathContainer.parsePath(operationPath);
        if (OWNER_ONLY_AIVEN_CONNECTION.stream().anyMatch(rule -> rule.documents(method, path))) return List.of();
        return rules.entrySet().stream()
                .filter(entry -> entry.getValue().stream().anyMatch(rule -> rule.documents(method,path)))
                .map(entry -> entry.getKey().id()).sorted().toList();
    }

    public boolean oracleWorkspace(HttpServletRequest request, Set<ApiKeyScope> scopes) {
        return scopes.contains(ApiKeyScope.ORACLE_MANAGE)
                && rules.get(ApiKeyScope.ORACLE_MANAGE).stream().anyMatch(rule -> rule.request().matches(request));
    }
}
