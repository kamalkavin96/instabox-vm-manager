package com.kamalkavin96.backend.security.config;

import com.kamalkavin96.backend.security.repository.OwnerRepository;
import com.kamalkavin96.backend.security.service.ApiKeyService;
import com.kamalkavin96.backend.security.service.AuditService;
import com.kamalkavin96.backend.security.service.RateLimitService;
import com.kamalkavin96.backend.security.model.ApiKeyPrincipal;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.web.header.writers.StaticHeadersWriter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import com.kamalkavin96.backend.security.service.GoogleOwnerService;
import com.kamalkavin96.backend.security.websocket.SessionWebSocketGuard;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.OAuth2AuthorizedClient;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizedClientRepository;
import org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver;
import org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestCustomizers;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.filter.CorsFilter;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration(proxyBeanMethods = false)
@EnableWebSecurity
public class SecurityConfig {
    private final AuthProperties properties;
    private final GoogleOwnerService google;
    private final OwnerRepository owners;
    private final ApiKeyService keys;
    private final SessionWebSocketGuard sockets;
    private final HardeningProperties hardening;
    private final ApiKeyScopePolicy policy;
    private final RateLimitService limits;
    private final AuditService audit;
    private final boolean swaggerEnabled;

    public SecurityConfig(AuthProperties properties, GoogleOwnerService google, OwnerRepository owners,
                          ApiKeyService keys, SessionWebSocketGuard sockets,HardeningProperties hardening,
                          ApiKeyScopePolicy policy,RateLimitService limits,AuditService audit,
                          @Value("${springdoc.swagger-ui.enabled:true}") boolean swaggerEnabled) {
        this.properties = properties;
        this.google = google;
        this.owners = owners;
        this.keys = keys;
        this.sockets = sockets;this.hardening=hardening;this.policy=policy;this.limits=limits;this.audit=audit;this.swaggerEnabled=swaggerEnabled;
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of(properties.origin()));
        cors.setAllowedMethods(List.of("GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("*"));
        cors.setExposedHeaders(List.of("Content-Disposition", "Content-Length", "Retry-After"));
        cors.setAllowCredentials(true);
        cors.setMaxAge(600L);
        var source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", cors);
        return source;
    }

    private void common(HttpSecurity http) throws Exception {
        http.headers(h -> {
            h.referrerPolicy(p -> p.policy(ReferrerPolicy.NO_REFERRER));
            h.addHeaderWriter(new StaticHeadersWriter("Permissions-Policy","camera=(), microphone=(), geolocation=(), payment=()"));
            if (hardening.production) {
                h.contentSecurityPolicy(c -> c.policyDirectives(hardening.csp()));
                h.httpStrictTransportSecurity(s -> s.includeSubDomains(false).maxAgeInSeconds(31536000)
                        .requestMatcher(req -> true));
            }
        });
        http.addFilterAfter(new PeerRateLimitFilter(limits),CorsFilter.class);
    }

    // Exactly one provider-to-provider callback uses its existing HMAC signature,
    // timestamp and replay validation. No session or API key is required for it.
    @Bean
    @Order(1)
    SecurityFilterChain signedWebhook(HttpSecurity http) throws Exception {
        common(http);
        http.securityMatcher(PathPatternRequestMatcher.withDefaults()
                        .matcher(HttpMethod.POST, "/api/v1/render/webhook-receiver/{owner}"))
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .requestCache(c -> c.disable())
                .csrf(c -> c.disable())
                .addFilterAfter(new AuditRequestFilter(limits,audit,keys),PeerRateLimitFilter.class)
                .authorizeHttpRequests(a -> a.anyRequest().permitAll());
        return http.build();
    }

    // A supplied key always selects this stateless chain; an invalid key cannot
    // silently fall back to a browser cookie. Browser-only routes remain forbidden.
    @Bean
    @Order(2)
    SecurityFilterChain apiKeyChain(HttpSecurity http) throws Exception {
        common(http);
        http.securityMatcher(req -> req.getHeader(ApiKeyAuthenticationFilter.HEADER) != null)
                .cors(Customizer.withDefaults())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .requestCache(c -> c.disable())
                .csrf(c -> c.disable())
                .addFilterAfter(new ApiKeyAuthenticationFilter(keys,policy,audit), PeerRateLimitFilter.class)
                .addFilterAfter(new AuditRequestFilter(limits,audit,keys),ApiKeyAuthenticationFilter.class)
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) -> error(res, 401, "Authentication required"))
                        .accessDeniedHandler((req, res, ex) -> error(res, 403, "API key cannot access this endpoint")))
                .authorizeHttpRequests(a -> a
                        .dispatcherTypeMatchers(DispatcherType.ASYNC, DispatcherType.ERROR).permitAll()
                        .requestMatchers(SwaggerLoginNavigation.DOCS).denyAll()
                        .requestMatchers("/api/v1/auth/**").denyAll()
                        .requestMatchers("/api/v1/aiven/services/*/connection", "/api/v1/aiven/services/*/connection/**").denyAll()
                        .requestMatchers("/api/**").access((auth,ctx) -> new AuthorizationDecision(
                                auth.get()!=null && auth.get().getPrincipal() instanceof ApiKeyPrincipal key
                                        && policy.allows(ctx.getRequest(),key.scopes())))
                        .anyRequest().denyAll());
        return http.build();
    }

    @Bean
    @Order(3)
    SecurityFilterChain browserChain(HttpSecurity http, ClientRegistrationRepository registrations) throws Exception {
        common(http);
        var resolver = new DefaultOAuth2AuthorizationRequestResolver(registrations, "/oauth2/authorization");
        resolver.setAuthorizationRequestCustomizer(builder -> {
            OAuth2AuthorizationRequestCustomizers.withPkce().accept(builder);
            builder.additionalParameters(parameters -> parameters.put("prompt", "select_account"));
        });
        http.cors(Customizer.withDefaults())
                // Spring Security SPA support uses the XSRF-TOKEN cookie and
                // X-XSRF-TOKEN header; authenticating cookies remain HttpOnly.
                .csrf(c -> c.spa())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
                        .sessionFixation(f -> f.changeSessionId()))
                .requestCache(c -> c.disable())
                .addFilterAfter(new OwnerSessionFilter(google, owners,hardening,sockets,swaggerEnabled), PeerRateLimitFilter.class)
                .addFilterAfter(new AuditRequestFilter(limits,audit,keys),OwnerSessionFilter.class)
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) -> {
                            if (swaggerEnabled && SwaggerLoginNavigation.entry(req)) SwaggerLoginNavigation.start(req,res);
                            else error(res, 401, "Authentication required");
                        })
                        .accessDeniedHandler((req, res, ex) -> error(res, 403, "Access denied or CSRF token invalid")))
                .oauth2Login(o -> o
                        .loginPage("/app/login")
                        .authorizationEndpoint(a -> a.authorizationRequestResolver(resolver))
                        .authorizedClientRepository(new DiscardingAuthorizedClients())
                        .userInfoEndpoint(u -> u.oidcUserService(google))
                        .successHandler((req,res,auth) -> {
                            req.setAttribute(AuditService.EVENT,"LOGIN_SUCCESS");
                            if (auth.getPrincipal() instanceof OidcUser user) req.setAttribute(AuditService.SUBJECT,user.getSubject());
                            if (!swaggerEnabled || !SwaggerLoginNavigation.resume(req,res))
                                res.sendRedirect(properties.appUrl()+"login");
                        })
                        .failureHandler((req, res, ex) -> {
                            req.setAttribute(AuditService.EVENT,"LOGIN_FAILURE");
                            var session = req.getSession(false);
                            if (session != null) session.invalidate();
                            boolean denied = ex instanceof OAuth2AuthenticationException failure
                                    && "account_not_allowed".equals(failure.getError().getErrorCode());
                            res.sendRedirect(properties.appUrl() + "login?error=" + (denied ? "account" : "oauth"));
                        }))
                .logout(l -> l.logoutUrl("/api/v1/auth/logout")
                        .addLogoutHandler((req, res, auth) -> {
                            var session = req.getSession(false);
                            if (session != null) sockets.closeForSession(session.getId());
                        })
                        .invalidateHttpSession(true)
                        .clearAuthentication(true)
                        .logoutSuccessHandler((req, res, auth) -> {
                            res.setHeader("Cache-Control", "no-store");
                            res.setStatus(HttpServletResponse.SC_NO_CONTENT);
                        }))
                .authorizeHttpRequests(a -> a
                        .dispatcherTypeMatchers(DispatcherType.ASYNC, DispatcherType.ERROR).permitAll()
                        .requestMatchers(HttpMethod.GET, "/", "/app", "/app/**", "/index.html",
                                "/assets/**", "/favicon.svg", "/icons.svg",
                                "/oauth2/authorization/google", "/login/oauth2/code/google").permitAll()
                        .requestMatchers(HttpMethod.HEAD, "/", "/app", "/app/**", "/index.html",
                                "/assets/**", "/favicon.svg", "/icons.svg").permitAll()
                        // Swagger HTML, assets, and JSON/YAML specs are owner-only; API keys never unlock docs.
                        .requestMatchers(SwaggerLoginNavigation.DOCS).access((auth,ctx) -> new AuthorizationDecision(
                                swaggerEnabled && auth.get()!=null && auth.get().getPrincipal() instanceof OidcUser
                                        && auth.get().getAuthorities().stream().anyMatch(a1 -> "ROLE_ADMIN".equals(a1.getAuthority()))))
                        .requestMatchers("/admin","/admin/**").access((auth,ctx) -> new AuthorizationDecision(!hardening.production && auth.get()!=null && auth.get().getAuthorities().stream().anyMatch(a1 -> "ROLE_ADMIN".equals(a1.getAuthority()))))
                        .requestMatchers("/actuator/health","/actuator/info").hasRole("ADMIN")
                        .requestMatchers("/actuator/**").denyAll()
                        .anyRequest().hasRole("ADMIN"));
        return http.build();
    }

    static void error(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setHeader("Cache-Control", "no-store");
        response.getWriter().write("{\"message\":\"" + message + "\"}");
    }

    // No Google API calls are made on behalf of the user after login, therefore
    // do not keep Google's access/refresh tokens in an authorized-client store.
    private static final class DiscardingAuthorizedClients implements OAuth2AuthorizedClientRepository {
        @Override public <T extends OAuth2AuthorizedClient> T loadAuthorizedClient(String id,
                Authentication principal, HttpServletRequest request) { return null; }
        @Override public void saveAuthorizedClient(OAuth2AuthorizedClient client,
                Authentication principal, HttpServletRequest request, HttpServletResponse response) {}
        @Override public void removeAuthorizedClient(String id, Authentication principal,
                HttpServletRequest request, HttpServletResponse response) {}
    }
}
