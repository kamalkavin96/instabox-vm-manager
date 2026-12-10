package com.kamalkavin96.backend.aiven.controller.kafka;

import com.kamalkavin96.backend.aiven.dto.api.kafka.request.*;

import com.kamalkavin96.backend.aiven.dto.api.kafka.response.*;

import com.kamalkavin96.backend.aiven.service.kafka
        .AivenKafkaMessageService;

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
@Tag(

        name = "Aiven Kafka Message Explorer",

        description = "Kafka message publishing, browsing and partition metadata"
)
public class AivenKafkaMessageController {

    private static final String MESSAGES =

            "/credentials/{credentialId}"

                    + "/services/{serviceId}"

                    + "/kafka/messages";

    private final AivenKafkaMessageService messageService;

    @PostMapping(MESSAGES + "/publish")
    @Operation(
            summary = "Publish a Kafka message"
    )
    public ResponseEntity<AivenKafkaPublishResponse> publish(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @Valid
            @RequestBody
            AivenKafkaPublishRequest request) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(

                        messageService.publish(

                                credentialId,

                                serviceId,

                                request
                        )
                );
    }

    @PostMapping(MESSAGES + "/browse")
    @Operation(
            summary = "Browse Kafka messages without committing offsets"
    )
    public ResponseEntity<AivenKafkaBrowseResponse> browse(

            @PathVariable Long credentialId,

            @PathVariable Long serviceId,

            @Valid
            @RequestBody
            AivenKafkaBrowseRequest request) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(

                        messageService.browse(

                                credentialId,

                                serviceId,

                                request
                        )
                );
    }

    @PostMapping(MESSAGES + "/partitions")
    @Operation(
            summary = "Retrieve Kafka partition metadata and offsets"
    )
    public ResponseEntity<List<AivenKafkaPartitionResponse>>
            getPartitions(

                    @PathVariable Long credentialId,

                    @PathVariable Long serviceId,

                    @Valid
                    @RequestBody
                    AivenKafkaPartitionRequest request) {

        return ResponseEntity.ok()

                .cacheControl(CacheControl.noStore())

                .body(

                        messageService.getPartitions(

                                credentialId,

                                serviceId,

                                request
                        )
                );
    }
}