package com.kamalkavin96.backend.ssh.lifecycle;

import com.kamalkavin96.backend.ssh.connection.SshConnectionRegistry;
import com.kamalkavin96.backend.ssh.executor.SshTaskExecutor;
import com.kamalkavin96.backend.ssh.properties.SshManagerProperties;
import com.kamalkavin96.backend.ssh.service.SshSessionManager;
import com.kamalkavin96.backend.ssh.source.VmSource;
import com.kamalkavin96.backend.ssh.util.SshResourceUtils;

import jakarta.annotation.PreDestroy;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

@Slf4j
@Component
@RequiredArgsConstructor
public class SshApplicationLifecycle {

    private final List<VmSource> sources;

    private final SshSessionManager sessionManager;
    private final SshConnectionRegistry registry;
    private final SshTaskExecutor executor;
    private final SshManagerProperties properties;

    private final AtomicBoolean initialized =
            new AtomicBoolean(false);

    private final AtomicBoolean stopped =
            new AtomicBoolean(false);

    @EventListener(ApplicationReadyEvent.class)
    public void initialize() {

        if (!properties.isEnabled()
                || !initialized.compareAndSet(false, true)) {

            return;
        }

        for (VmSource source : sources) {

            try {

                var configs = source.load();

                if (configs == null) {
                    continue;
                }

                for (var config : configs) {

                    try {

                        sessionManager.registerAndConnect(config);

                    } catch (Exception exception) {

                        log.warn(
                                "SSH configuration registration failed: {}",
                                exception.getClass().getSimpleName()
                        );
                    }
                }

            } catch (Exception exception) {

                log.warn(
                        "SSH source initialization failed: source={}, type={}",
                        source.getClass().getSimpleName(),
                        exception.getClass().getSimpleName()
                );
            }
        }

        log.info(
                "SSH module initialized: registered={}",
                registry.size()
        );
    }

    @PreDestroy
    public void shutdown() {

        if (!stopped.compareAndSet(false, true)) {
            return;
        }

        log.info("Shutting down SSH module");

        registry.stopAccepting();

        executor.stopAccepting();

        for (var connection : registry.findAll()) {

            var session = connection.detach(true, true);

            SshResourceUtils.closeQuietly(session);
        }

        executor.shutdown();

        registry.clear();

        log.info("SSH module shutdown completed");
    }
}