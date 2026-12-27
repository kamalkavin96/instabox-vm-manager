package com.kamalkavin96.backend.security.controller;

import com.kamalkavin96.backend.security.dto.ApiKeyDtos;
import com.kamalkavin96.backend.security.service.ApiKeyService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final ApiKeyService keys;
    public AuthController(ApiKeyService keys) { this.keys = keys; }

    public record Profile(String email, String name, String role) {}

    @GetMapping("/session")
    public ResponseEntity<Profile> session(@AuthenticationPrincipal OidcUser user) {
        String name = user.getFullName();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(new Profile(user.getEmail(), name == null || name.isBlank() ? user.getEmail() : name, "ADMIN"));
    }

    @GetMapping("/api-keys")
    public ResponseEntity<List<ApiKeyDtos.Summary>> keys(@AuthenticationPrincipal OidcUser user) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(keys.list(user.getSubject()));
    }

    @PostMapping("/api-keys")
    public ResponseEntity<ApiKeyDtos.Created> create(@AuthenticationPrincipal OidcUser user,
                                                     @Valid @RequestBody ApiKeyDtos.Create request) {
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore())
                .body(keys.create(user.getSubject(), request));
    }

    @DeleteMapping("/api-keys/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revoke(@AuthenticationPrincipal OidcUser user, @PathVariable UUID id) {
        keys.revoke(user.getSubject(), id);
    }
}
