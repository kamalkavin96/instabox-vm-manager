package com.kamalkavin96.backend.aiven.controller.postgresql;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.*;
import com.kamalkavin96.backend.aiven.dto.client.postgresql.request.*;
import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.service.postgresql.AivenPostgresUserService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/aiven")
@Tag(name = "Aiven PostgreSQL Users", description = "PostgreSQL service user management")
public class AivenPostgresUserController {

    private static final String USERS = "/services/{serviceId}/postgresql/users";

    private static final String LIVE_USERS = "/credentials/{credentialId}" + USERS;

    private final AivenPostgresUserService userService;

    @Value("${aiven.postgresql.user-mutations.enabled:false}")
    private boolean userMutationsEnabled;

    @GetMapping(USERS)
    @Operation(summary = "List locally stored PostgreSQL users")
    public ResponseEntity<List<AivenPostgresUserResponse>> getUsers(

            @PathVariable Long serviceId,

            @RequestParam(defaultValue = "false") boolean includeMissing) {

        return ResponseEntity.ok(
                userService.getUsers(
                        serviceId,
                        includeMissing));
    }

    @PostMapping(LIVE_USERS + "/sync")
    @Operation(summary = "Synchronize PostgreSQL users")
    public ResponseEntity<List<AivenPostgresUserResponse>> syncUsers(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId) {

        return ResponseEntity.ok(
                userService.syncUsers(
                        credentialId,
                        serviceId));
    }

    @PostMapping(LIVE_USERS)
    @Operation(summary = "Create a PostgreSQL user")
    public ResponseEntity<AivenPostgresUserCredentialResponse> createUser(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @Valid @RequestBody AivenPostgresUserCreateRequest request) {

        requireMutationsEnabled();

        return ResponseEntity

                .status(HttpStatus.CREATED)

                .cacheControl(CacheControl.noStore())

                .body(
                        userService.createUser(
                                credentialId,
                                serviceId,
                                request));
    }

    @PutMapping(LIVE_USERS + "/{username}/password")
    @Operation(summary = "Reset PostgreSQL user password")
    public ResponseEntity<AivenMessageResponse> resetPassword(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @PathVariable String username,

            @RequestParam String confirmation,

            @Valid @RequestBody(required = false) AivenPostgresUserPasswordRequest request) {

        requireMutationsEnabled();

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        userService.resetPassword(

                                credentialId,

                                serviceId,

                                username,

                                confirmation,

                                request));
    }

    @DeleteMapping(LIVE_USERS + "/{username}")
    @Operation(summary = "Delete a PostgreSQL user")
    public ResponseEntity<AivenMessageResponse> deleteUser(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @PathVariable String username,

            @RequestParam String confirmation) {

        requireMutationsEnabled();

        return ResponseEntity.ok(
                userService.deleteUser(

                        credentialId,

                        serviceId,

                        username,

                        confirmation));
    }

    private void requireMutationsEnabled() {

        if (!userMutationsEnabled) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "PostgreSQL user mutations are disabled");
        }
    }
}