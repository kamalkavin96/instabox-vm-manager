package com.kamalkavin96.backend.ssh.scheduler;

import com.kamalkavin96.backend.ssh.service.SshConnectionService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class SshReconnectScheduler {

    private final SshConnectionService connectionService;

    @Scheduled(
            fixedDelayString =
                    "${ssh.retry.scan-interval-ms:5000}",

            initialDelayString =
                    "${ssh.retry.scan-interval-ms:5000}"
    )
    public void reconcile() {

        try {

            connectionService.reconcile();

        } catch (Exception exception) {

            log.error(
                    "SSH reconciliation failed: {}",
                    exception.getClass().getSimpleName()
            );
        }
    }
}