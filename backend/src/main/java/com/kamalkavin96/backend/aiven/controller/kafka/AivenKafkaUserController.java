package com.kamalkavin96.backend.aiven.controller.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaUserResponse;

import com.kamalkavin96.backend.aiven.dto.client.kafka.request.AivenKafkaUserCreateRequest;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaUserDto;

import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.service.kafka.AivenKafkaUserService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/aiven")
@Tag(
        name = "Aiven Kafka Users",
        description = "Kafka service user management"
)
public class AivenKafkaUserController {

    private static final String USERS =
            "/services/{serviceId}/kafka/users";

    private static final String LIVE_USERS =
            "/credentials/{credentialId}" + USERS;

    private static final String USER_DETAILS =
            LIVE_USERS + "/{username}";

    private final AivenKafkaUserService userService;

    @GetMapping(USERS)
    @Operation(summary = "List locally synchronized Kafka users")
    public ResponseEntity<List<AivenKafkaUserResponse>>
    getUsers(

            @PathVariable Long serviceId,

            @RequestParam(defaultValue = "false")
            boolean includeMissing) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        userService.getUsers(
                                serviceId,
                                includeMissing
                        )
                );
    }

    @GetMapping(USERS + "/{username}")
    @Operation(summary = "Retrieve local Kafka user")
    public ResponseEntity<AivenKafkaUserResponse>
    getLocalUser(

            @PathVariable Long serviceId,

            @PathVariable String username) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        userService.getLocalUser(
                                serviceId,
                                username
                        )
                );
    }

    @PostMapping(LIVE_USERS + "/sync")
    @Operation(summary = "Synchronize Kafka users")
    public ResponseEntity<List<AivenKafkaUserResponse>>
    syncUsers(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        userService.syncUsers(
                                credentialId,
                                serviceId
                        )
                );
    }

    @GetMapping(USER_DETAILS)
    @Operation(summary = "Retrieve live Kafka user metadata")
    public ResponseEntity<AivenKafkaUserDto>
    getUser(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @PathVariable String username) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        userService.getUser(
                                credentialId,
                                serviceId,
                                username
                        )
                );
    }

    @PostMapping(LIVE_USERS)
    @Operation(summary = "Create Kafka service user")
    public ResponseEntity<AivenKafkaUserDto>
    createUser(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @Valid
            @RequestBody
            AivenKafkaUserCreateRequest request) {

        return ResponseEntity

                .status(HttpStatus.CREATED)

                .cacheControl(CacheControl.noStore())

                .body(
                        userService.createUser(
                                credentialId,
                                serviceId,
                                request
                        )
                );
    }

    @DeleteMapping(USER_DETAILS)
    @Operation(summary = "Delete Kafka service user")
    public ResponseEntity<AivenMessageResponse>
    deleteUser(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @PathVariable String username,

            @RequestParam String confirmation) {

        return ResponseEntity.ok(

                userService.deleteUser(

                        credentialId,

                        serviceId,

                        username,

                        confirmation
                )
        );
    }
}