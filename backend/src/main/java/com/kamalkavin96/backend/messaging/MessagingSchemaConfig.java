package com.kamalkavin96.backend.messaging;

import com.kamalkavin96.backend.messaging.TopicSchemaRegistry.TopicSchemaRule;
import jakarta.annotation.PostConstruct;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;

@Configuration
@RequiredArgsConstructor
public class MessagingSchemaConfig {

    private final TopicSchemaRegistry schemaRegistry;

    @PostConstruct
    public void registerSchemas() {
        schemaRegistry.register(new TopicSchemaRule(
                "instabox.events",
                Set.of(
                        "DOCKER_SYNC_REQUESTED", 
                        "DOCKER_SYNC_COMPLETED", 
                        "PORT_RENAMED", 
                        "PORT_SYNC_REQUESTED"
                    ),
                Set.of("machineId")));

    }
}