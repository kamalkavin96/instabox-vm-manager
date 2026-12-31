package com.kamalkavin96.backend.aiven.controller;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.dto.request.AivenConnectionRevealRequest;
import com.kamalkavin96.backend.aiven.dto.response.AivenConnectionDetailsResponse;
import com.kamalkavin96.backend.aiven.dto.response.AivenConnectionRevealResponse;
import com.kamalkavin96.backend.aiven.exception.AivenException;
import com.kamalkavin96.backend.aiven.service.AivenConnectionDetailsService;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/aiven/services/{id}/connection")
@RequiredArgsConstructor
public class AivenConnectionDetailsController {
    private final AivenConnectionDetailsService connections;

    @GetMapping
    @Operation(summary = "Get synchronized connection metadata (owner session only)")
    public ResponseEntity<AivenConnectionDetailsResponse> details(
            @PathVariable UUID id, Authentication authentication, HttpServletResponse response) {
        ownerOnly(authentication, response);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(connections.getDetails(id));
    }

    @PostMapping("/reveal")
    @Operation(summary = "Reveal one synchronized credential (owner session and CSRF required)")
    public ResponseEntity<AivenConnectionRevealResponse> reveal(
            @PathVariable UUID id, @Valid @RequestBody AivenConnectionRevealRequest request,
            Authentication authentication, HttpServletResponse response) {
        ownerOnly(authentication, response);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(connections.reveal(id, request.key()));
    }

    static void ownerOnly(Authentication authentication, HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-store");
        response.setHeader("Pragma", "no-cache");
        if (authentication == null || !authentication.isAuthenticated()
                || !(authentication.getPrincipal() instanceof OidcUser)
                || authentication.getAuthorities().stream().noneMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()))) {
            throw new AivenException(AivenErrorCode.ACCESS_DENIED);
        }
    }
}
