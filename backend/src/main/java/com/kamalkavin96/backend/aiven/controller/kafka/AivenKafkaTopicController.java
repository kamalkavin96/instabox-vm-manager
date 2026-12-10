package com.kamalkavin96.backend.aiven.controller.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.AivenKafkaTopicResponse;

import com.kamalkavin96.backend.aiven.dto.client.kafka.request.*;
import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaTopicDetailsDto;

import com.kamalkavin96.backend.aiven.dto.common.AivenMessageResponse;

import com.kamalkavin96.backend.aiven.service.kafka.AivenKafkaTopicService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/aiven")
@Tag(name = "Aiven Kafka Topics", description = "Kafka topic management and synchronization")
public class AivenKafkaTopicController {

    private static final String TOPICS = "/services/{serviceId}/kafka/topics";

    private static final String LIVE_TOPICS = "/credentials/{credentialId}" + TOPICS;

    private static final String TOPIC_DETAILS = LIVE_TOPICS + "/{topicName}";

    private final AivenKafkaTopicService topicService;

    @GetMapping(TOPICS)
    @Operation(summary = "List locally synchronized Kafka topics")
    public ResponseEntity<List<AivenKafkaTopicResponse>> getTopics(

            @PathVariable Long serviceId,

            @RequestParam(defaultValue = "false") boolean includeMissing) {

        return ResponseEntity.ok(

                topicService.getTopics(
                        serviceId,
                        includeMissing));
    }

    @PostMapping(LIVE_TOPICS + "/sync")
    @Operation(summary = "Synchronize Kafka topics")
    public ResponseEntity<List<AivenKafkaTopicResponse>> syncTopics(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId) {

        return ResponseEntity.ok(

                topicService.syncTopics(
                        credentialId,
                        serviceId));
    }

    @GetMapping(TOPIC_DETAILS)
    @Operation(summary = "Retrieve live Kafka topic details")
    public ResponseEntity<AivenKafkaTopicDetailsDto> getTopic(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @PathVariable String topicName) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(
                        topicService.getTopic(
                                credentialId,
                                serviceId,
                                topicName));
    }

    @PostMapping(LIVE_TOPICS)
    @Operation(summary = "Create Kafka topic")
    public ResponseEntity<AivenMessageResponse> createTopic(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @Valid @RequestBody AivenKafkaTopicCreateRequest request) {

        return ResponseEntity.ok(

                topicService.createTopic(
                        credentialId,
                        serviceId,
                        request));
    }

    @PatchMapping(TOPIC_DETAILS)
    @Operation(summary = "Update Kafka topic")
    public ResponseEntity<AivenMessageResponse> updateTopic(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @PathVariable String topicName,

            @RequestParam String confirmation,

            @Valid @RequestBody AivenKafkaTopicUpdateRequest request) {

        return ResponseEntity.ok(

                topicService.updateTopic(
                        credentialId,
                        serviceId,
                        topicName,
                        request,
                        confirmation));
    }

    @DeleteMapping(TOPIC_DETAILS)
    @Operation(summary = "Delete Kafka topic")
    public ResponseEntity<AivenMessageResponse> deleteTopic(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @PathVariable String topicName,

            @RequestParam String confirmation) {

        return ResponseEntity.ok(

                topicService.deleteTopic(
                        credentialId,
                        serviceId,
                        topicName,
                        confirmation));
    }
}