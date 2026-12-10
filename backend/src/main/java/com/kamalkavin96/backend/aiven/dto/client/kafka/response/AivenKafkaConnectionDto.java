package com.kamalkavin96.backend.aiven.dto.client.kafka.response;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record AivenKafkaConnectionDto(

        @JsonProperty("service_name") String serviceName,

        @JsonProperty("service_type") String serviceType,

        @JsonProperty("service_version") String serviceVersion,

        String project,

        String state,

        List<Component> components

) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Component(

            String component,

            String host,

            Integer port,

            String route,

            String usage,

            String kafkaAuthenticationMethod

    ) {

        public Component(

                String component,

                String host,

                Integer port,

                String route,

                String usage,

                @JsonProperty("kafka_authentication_method") String kafkaAuthenticationMethod

        ) {

            this.component = component;
            this.host = host;
            this.port = port;
            this.route = route;
            this.usage = usage;
            this.kafkaAuthenticationMethod = kafkaAuthenticationMethod;
        }
    }
}