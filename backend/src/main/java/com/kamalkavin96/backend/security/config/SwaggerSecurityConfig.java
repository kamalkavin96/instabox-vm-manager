package com.kamalkavin96.backend.security.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.responses.ApiResponses;
import java.util.ArrayList;
import java.util.List;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Only documents the existing security policy. Spring Security still authenticates and authorizes every request. */
@Configuration(proxyBeanMethods = false)
public class SwaggerSecurityConfig {
    static final String KEY_SECURITY = "ApiKeyAuth";
    static final String OWNER_SECURITY = "OwnerSession";

    @Bean
    OpenAPI infrastructureOpenAPI(@Value("${server.servlet.session.cookie.name:IM_SESSION}") String sessionCookie) {
        return new OpenAPI()
                .info(new Info().title("Infrastructure Manager API").description("""
                        Swagger requires the authorized Google owner session. To test a service credential,
                        create a scoped key in Settings, click Authorize, and enter it only in ApiKeyAuth.
                        The key is sent as X-API-Key. A supplied key takes precedence over the browser session;
                        an invalid or insufficiently scoped key is rejected, never upgraded to owner access.
                        When no key is supplied, your existing Google session can authorize browser operations.
                        OwnerSession documents the HttpOnly browser cookie; never copy or enter its value.
                        Management scopes may modify infrastructure, access credentials, or execute commands.
                        Use HTTPS outside local development, and do not share generated curl commands containing credentials.
                        """).version("v1"))
                // Relative server prevents Host/forwarded-header-derived or third-party targets from receiving keys.
                .servers(List.of(new Server().url("/").description("Current backend origin")))
                .components(new Components()
                        .addSecuritySchemes(KEY_SECURITY, new SecurityScheme().type(SecurityScheme.Type.APIKEY)
                                .in(SecurityScheme.In.HEADER).name(ApiKeyAuthenticationFilter.HEADER)
                                .description("Paste a scoped API key from Settings. Never send it in a URL."))
                        .addSecuritySchemes(OWNER_SECURITY, new SecurityScheme().type(SecurityScheme.Type.APIKEY)
                                .in(SecurityScheme.In.COOKIE).name(sessionCookie)
                                .description("Automatic HttpOnly Google owner session. Sign in through the protected Swagger page; do NOT enter a cookie value here.")))
                .addSecurityItem(new SecurityRequirement().addList(OWNER_SECURITY));
    }

    @Bean
    OpenApiCustomizer documentAuthentication(ApiKeyScopePolicy policy) {
        return api -> {
            if (api.getPaths() == null) return;
            // This endpoint uses a separately verified provider HMAC, not an API key or owner cookie.
            api.getPaths().keySet().removeIf(path -> path.startsWith("/api/v1/render/webhook-receiver/"));
            api.getPaths().forEach((path,item) -> item.readOperationsMap().forEach((method,operation) -> {
                var scopes = policy.documentedScopes(method.name(),path);
                var requirements = new ArrayList<SecurityRequirement>();
                if (!scopes.isEmpty()) requirements.add(new SecurityRequirement().addList(KEY_SECURITY));
                requirements.add(new SecurityRequirement().addList(OWNER_SECURITY));
                // Separate requirement objects mean OR (not both credentials required).
                operation.setSecurity(requirements);
                operation.addExtension("x-api-key-scopes", scopes);
                String securityNote = scopes.isEmpty()
                        ? "**Authentication:** Google owner session only. API keys cannot authorize this operation."
                        : "**Authentication:** scoped API key with any of `" + String.join("`, `",scopes)
                            + "`, or the Google owner session. If a key is supplied, its own scope controls access.";
                if (ApiKeyScopePolicy.hostingTemplate(path)) {
                    securityNote += " For the provider path variable, amplify:manage only authorizes amplify; koyeb:manage only authorizes koyeb.";
                }
                String description=operation.getDescription();
                operation.setDescription(description == null || description.isBlank()
                        ? securityNote : description + "\n\n" + securityNote);
                var responses = operation.getResponses();
                if (responses == null) { responses = new ApiResponses(); operation.setResponses(responses); }
                responses.putIfAbsent("401",new ApiResponse().description("Authentication required or API key invalid, expired or revoked"));
                responses.putIfAbsent("403",new ApiResponse().description("Permission denied or browser CSRF token invalid"));
                responses.putIfAbsent("429",new ApiResponse().description("Rate limit exceeded; retry after Retry-After"));
            }));
        };
    }
}
