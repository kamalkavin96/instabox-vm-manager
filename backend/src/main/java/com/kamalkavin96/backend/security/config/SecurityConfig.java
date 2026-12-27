package com.kamalkavin96.backend.security.config;

import com.kamalkavin96.backend.security.repository.OwnerRepository;
import com.kamalkavin96.backend.security.service.ApiKeyService;
import com.kamalkavin96.backend.security.service.GoogleOwnerService;
import com.kamalkavin96.backend.security.websocket.SessionWebSocketGuard;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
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
import org.springframework.security.web.context.SecurityContextHolderFilter;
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

    public SecurityConfig(AuthProperties properties, GoogleOwnerService google, OwnerRepository owners,
                          ApiKeyService keys, SessionWebSocketGuard sockets) {
        this.properties = properties;
        this.google = google;
        this.owners = owners;
        this.keys = keys;
        this.sockets = sockets;
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(List.of(properties.origin()));
        cors.setAllowedMethods(List.of("GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("*"));
        cors.setExposedHeaders(List.of("Content-Disposition", "Content-Length"));
        cors.setAllowCredentials(true);
        cors.setMaxAge(600L);
        var source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", cors);
        return source;
    }

    // Exactly one provider-to-provider callback uses its existing HMAC signature,
    // timestamp and replay validation. No session or API key is required for it.
    @Bean
    @Order(1)
    SecurityFilterChain signedWebhook(HttpSecurity http) throws Exception {
        http.securityMatcher(PathPatternRequestMatcher.withDefaults()
                        .matcher(HttpMethod.POST, "/api/v1/render/webhook-receiver/{owner}"))
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .requestCache(c -> c.disable())
                .csrf(c -> c.disable())
                .authorizeHttpRequests(a -> a.anyRequest().permitAll());
        return http.build();
    }

    // A supplied key always selects this stateless chain; an invalid key cannot
    // silently fall back to a browser cookie. Browser-only routes remain forbidden.
    @Bean
    @Order(2)
    SecurityFilterChain apiKeyChain(HttpSecurity http) throws Exception {
        http.securityMatcher(req -> req.getHeader(ApiKeyAuthenticationFilter.HEADER) != null)
                .cors(Customizer.withDefaults())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .requestCache(c -> c.disable())
                .csrf(c -> c.disable())
                .addFilterAfter(new ApiKeyAuthenticationFilter(keys), SecurityContextHolderFilter.class)
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) -> error(res, 401, "Authentication required"))
                        .accessDeniedHandler((req, res, ex) -> error(res, 403, "API key cannot access this endpoint")))
                .authorizeHttpRequests(a -> a
                        .dispatcherTypeMatchers(DispatcherType.ASYNC, DispatcherType.ERROR).permitAll()
                        .requestMatchers("/api/v1/auth/**").denyAll()
                        .requestMatchers("/api/**").hasRole("API_KEY")
                        .anyRequest().denyAll());
        return http.build();
    }

    @Bean
    @Order(3)
    SecurityFilterChain browserChain(HttpSecurity http, ClientRegistrationRepository registrations) throws Exception {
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
                .addFilterAfter(new OwnerSessionFilter(google, owners), SecurityContextHolderFilter.class)
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) -> error(res, 401, "Authentication required"))
                        .accessDeniedHandler((req, res, ex) -> error(res, 403, "Access denied or CSRF token invalid")))
                .oauth2Login(o -> o
                        .loginPage("/app/login")
                        .authorizationEndpoint(a -> a.authorizationRequestResolver(resolver))
                        .authorizedClientRepository(new DiscardingAuthorizedClients())
                        .userInfoEndpoint(u -> u.oidcUserService(google))
                        .successHandler((req, res, auth) -> res.sendRedirect(properties.appUrl() + "login"))
                        .failureHandler((req, res, ex) -> {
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
