package com.kamalkavin96.backend.aiven.dto.client.kafka.request;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import com.kamalkavin96.backend.aiven.enums.AivenMetricsPeriod;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record AivenKafkaMetricsRequest(

        AivenMetricsPeriod period,

        @JsonProperty("kafka_topic_name")
        String kafkaTopicName

) {

    public AivenKafkaMetricsRequest {

        if (period == null) {

            period = AivenMetricsPeriod.HOUR;
        }
    }
}