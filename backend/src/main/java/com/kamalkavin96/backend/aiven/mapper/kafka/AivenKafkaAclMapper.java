package com.kamalkavin96.backend.aiven.mapper.kafka;

import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaAclDto;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaAclEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class AivenKafkaAclMapper {

    /**
     * Map provider ACL data to local inventory.
     */
    public void updateAcl(
            AivenKafkaAclDto source,
            AivenKafkaAclEntity target,
            AivenServiceEntity service,
            Instant syncedAt) {

        target.setService(service);

        target.setAclId(source.aclId());

        target.setUsername(source.username());

        target.setTopic(source.topic());

        target.setPermission(source.permission());

        target.setPresent(true);

        target.setLastSeenAt(syncedAt);

        target.setSyncedAt(syncedAt);
    }
}