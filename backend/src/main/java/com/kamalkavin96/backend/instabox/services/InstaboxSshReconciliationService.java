package com.kamalkavin96.backend.instabox.services;

import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.context.event.EventListener;
import org.springframework.boot.context.event.ApplicationReadyEvent;

import com.kamalkavin96.backend.instabox.source.InstaboxVmSource;

import com.kamalkavin96.backend.ssh.connection.SshConnectionRegistry;
import com.kamalkavin96.backend.ssh.service.SshSessionManager;
import com.kamalkavin96.backend.ssh.mapper.SshConfigurationMapper;
import com.kamalkavin96.backend.ssh.properties.SshManagerProperties;
import com.kamalkavin96.backend.ssh.dto.request.SshConnectionDto;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class InstaboxSshReconciliationService {

    private final InstaboxVmSource source;

    private final SshConnectionRegistry registry;

    private final SshSessionManager ssh;

    private final SshConfigurationMapper mapper;

    private final SshManagerProperties properties;

    private volatile boolean ready;

    @EventListener(ApplicationReadyEvent.class)
    public void ready() {

        ready = true;
    }

    @Scheduled(
            fixedDelayString =
                    "${instabox.ssh.reconcile-interval-ms:30000}"
    )
    public synchronized void reconcile() {

        if (!ready

                || !properties.isEnabled()

                || !registry.isAccepting()) {

            return;
        }

        try {

            Map<String, SshConnectionDto> desired =
                    source.load()
                            .stream()
                            .collect(Collectors.toMap(
                                    SshConnectionDto::getVmId,
                                    Function.identity()
                            ));

            removeObsoleteConnections(desired);

            for (SshConnectionDto dto : desired.values()) {

                try {

                    reconcileConnection(dto);

                } catch (Exception exception) {

                    log.warn(
                            "SSH reconciliation failed for {}: {}",
                            dto.getVmId(),
                            exception.getClass().getSimpleName()
                    );
                }
            }

        } catch (Exception exception) {

            log.warn(
                    "SSH reconciliation failed: {}",
                    exception.getClass().getSimpleName()
            );
        }
    }

    private void removeObsoleteConnections(
            Map<String, SshConnectionDto> desired) {

        for (var connection : registry.findAll()) {

            var config = connection.config();

            if (!"INSTABOX".equalsIgnoreCase(
                    config.metadata().provider())) {

                continue;
            }

            if (!desired.containsKey(config.vmId())) {

                ssh.remove(config.vmId());

                log.info(
                        "Removed obsolete Instabox SSH connection: {}",
                        config.vmId()
                );
            }
        }
    }

    private void reconcileConnection(SshConnectionDto dto) {

        String vmId = dto.getVmId();

        var desiredConfig = mapper.toConfig(dto);

        if (registry.contains(vmId)) {

            var existingConfig =
                    registry.require(vmId).config();

            if (!"INSTABOX".equalsIgnoreCase(
                    existingConfig.metadata().provider())) {

                return;
            }

            if (existingConfig.equals(desiredConfig)) {

                return;
            }

            ssh.remove(vmId);
        }

        ssh.registerAndConnect(dto);

        log.info(
                "Registered Instabox SSH connection: {}",
                vmId
        );
    }
}