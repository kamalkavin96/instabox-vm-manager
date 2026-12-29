package com.kamalkavin96.schedular.instabox.dto.client.response.machines;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

@JsonIgnoreProperties(ignoreUnknown = true)
public record InstaboxMachinesListResponseDto(

        List<Machine> machines,
        String nextCursor
    ) {
        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Machine(

                @JsonProperty("id")
                String machineId,

                String name,
                String desiredState,
                String state,
                Long revision,
                String operationId,
                Template template,
                Spec spec,
                Storage storage,
                Runtime runtime,
                Integer autoSuspendAfterSeconds,
                Integer maxRunMinutes,
                OffsetDateTime runStartedAt,
                OffsetDateTime readyAt,
                OffsetDateTime cooldownUntil,
                Map<String, Object> metadata,
                Boolean vault,
                String guestUser,
                String orgId,
                Boolean free,
                Long oomKills,
                OffsetDateTime createdAt,
                OffsetDateTime updatedAt
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Template(

                String id,
                String version,
                String digest
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Spec(

                Integer vcpus,
                Integer memMiB,
                Integer persistentDiskGiB,
                Integer rootDiskGiB
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Storage(

                Integer sizeGiB,
                String mountPath,
                Boolean persistent,
                Boolean synced,
                Long snapshotSeq
            ) {}

        @JsonIgnoreProperties(ignoreUnknown = true)
        public record Runtime(

                Boolean ready,
                Boolean processesPreserved
            ) {}
}
