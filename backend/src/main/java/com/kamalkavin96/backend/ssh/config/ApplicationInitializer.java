package com.kamalkavin96.backend.ssh.config;

import com.kamalkavin96.backend.ssh.dto.SshConnectionDto;
import com.kamalkavin96.backend.ssh.service.SshSessionManager;
import com.kamalkavin96.backend.ssh.source.VmSource;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.util.List;

/** Registers every VM from the active VmSource (all start DISCONNECTED) and connects them in the background. */
@Component
@Slf4j
@RequiredArgsConstructor
public class ApplicationInitializer implements ApplicationRunner {

    private final SshSessionManager sessionManager;
    private final VmSource vmSource;

    @Override
    public void run(ApplicationArguments args) {
        List<SshConnectionDto> vms = vmSource.loadVms();
        if (vms.isEmpty()) {
            log.warn("No VMs found in {}", vmSource.getClass().getSimpleName());
            return;
        }
        sessionManager.registerAll(vms);
        log.info("Registered {} VMs, connecting in background: {}", vms.size(), sessionManager.getSummary());
    }
}
