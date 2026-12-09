package com.kamalkavin96.backend.instabox.docker.scheduler;

import java.util.concurrent.Executors;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;

import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.docker.service.DockerSyncService;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
@ConditionalOnProperty(
        name = "instabox.docker.sync.enabled",
        havingValue = "true",
        matchIfMissing = true
)
public class DockerSyncScheduler {

    private final InstaboxMachineRepository machines;

    private final DockerSyncService sync;

    @Scheduled(
            fixedDelayString =
                    "${instabox.docker.sync.interval-ms:60000}",
            initialDelayString =
                    "${instabox.docker.sync.initial-delay-ms:15000}"
    )
    public void collect() {

        try (var pool = Executors.newFixedThreadPool(4)) {

            for (var machine : machines.findAll()) {

                String id = machine.getMachineId();

                pool.submit(() -> sync.sync(id));
            }
        }
    }
}