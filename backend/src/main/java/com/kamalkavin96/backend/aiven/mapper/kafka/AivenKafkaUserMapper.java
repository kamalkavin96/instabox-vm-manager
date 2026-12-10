package com.kamalkavin96.backend.aiven.mapper.kafka;

import com.kamalkavin96.backend.aiven.dto.client.kafka.response.AivenKafkaUserDto;

import com.kamalkavin96.backend.aiven.entity.kafka.AivenKafkaUserEntity;
import com.kamalkavin96.backend.aiven.entity.service.AivenServiceEntity;

import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class AivenKafkaUserMapper {

    /**
     * Map provider user metadata to local inventory.
     */
    public void updateUser(
            AivenKafkaUserDto source,
            AivenKafkaUserEntity target,
            AivenServiceEntity service,
            Instant syncedAt) {

        target.setService(service);

        target.setUsername(source.username());

        if (source.type() != null) {

            target.setUserType(source.type());
        }

        if (source.passwordEncryptionType() != null) {

            target.setPasswordEncryptionType(
                    source.passwordEncryptionType());
        }

        if (source.passwordUpdatedTime() != null) {

            target.setPasswordUpdatedAt(
                    source.passwordUpdatedTime());
        }

        target.setExpiringCertificateNotValidAfterAt(
                source.expiringCertificateNotValidAfterTime());

        target.setPresent(true);

        target.setLastSeenAt(syncedAt);

        target.setSyncedAt(syncedAt);
    }
}