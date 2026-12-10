package com.kamalkavin96.backend.aiven.controller.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaConsumerGroupResponse;

import com.kamalkavin96.backend.aiven.service.kafka.AivenKafkaConsumerGroupService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/aiven")
@Tag(name = "Aiven Kafka Consumer Groups", description = "Kafka consumer group and lag monitoring")
public class AivenKafkaConsumerGroupController {

    private static final String GROUPS = "/services/{serviceId}/kafka/consumer-groups";

    private static final String LIVE_GROUPS = "/credentials/{credentialId}" + GROUPS;

    private final AivenKafkaConsumerGroupService groupService;

    @GetMapping(GROUPS)
    @Operation(summary = "List synchronized consumer groups")
    public ResponseEntity<List<AivenKafkaConsumerGroupResponse>> getGroups(

            @PathVariable Long serviceId,

            @RequestParam(defaultValue = "false") boolean includeMissing) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        groupService.getGroups(
                                serviceId,
                                includeMissing));
    }

    @GetMapping(GROUPS + "/details")
    @Operation(summary = "Retrieve consumer group details")
    public ResponseEntity<AivenKafkaConsumerGroupResponse> getGroup(

            @PathVariable Long serviceId,

            @RequestParam String groupName) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        groupService.getGroup(
                                serviceId,
                                groupName));
    }

    @PostMapping(LIVE_GROUPS + "/sync")
    @Operation(summary = "Synchronize consumer groups and offsets")
    public ResponseEntity<List<AivenKafkaConsumerGroupResponse>> syncGroups(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        groupService.syncGroups(
                                credentialId,
                                serviceId));
    }
}