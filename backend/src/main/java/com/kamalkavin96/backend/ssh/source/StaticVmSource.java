package com.kamalkavin96.backend.ssh.source;

import com.kamalkavin96.backend.entity.instabox.InstaBoxSshConfig;
import com.kamalkavin96.backend.entity.instabox.InstaboxMachine;
import com.kamalkavin96.backend.repository.instabox.InstaBoxSshConfigRepository;
import com.kamalkavin96.backend.repository.instabox.InstaboxMachineRepository;
import com.kamalkavin96.backend.ssh.dto.SshConnectionDto;
import com.kamalkavin96.backend.ssh.enums.HostKeyVerificationType;
import com.kamalkavin96.backend.ssh.enums.SshAuthType;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "ssh.vm-source",havingValue = "static",matchIfMissing = true)
public class StaticVmSource implements VmSource {

    private final InstaboxMachineRepository instaboxMachineRepository;
    private final InstaBoxSshConfigRepository instaBoxSshConfigRepository;

    @Override
    @Transactional(readOnly = true)
    public List<SshConnectionDto> loadVms() {

        List<InstaboxMachine> machines = instaboxMachineRepository.findAll();

        if (machines.isEmpty()) {
            log.warn("No Instabox machines found");
            return List.of();
        }

        List<String> machineIds = machines.stream()
                .map(InstaboxMachine::getMachineId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        if (machineIds.isEmpty()) {
            return List.of();
        }

        Map<String, InstaBoxSshConfig> sshConfigMap =
                instaBoxSshConfigRepository
                        .findAllByMachineIdIn(machineIds)
                        .stream()
                        .collect(Collectors.toMap(InstaBoxSshConfig::getMachineId,Function.identity()));

        List<SshConnectionDto> connections = machines.stream()
                .map(machine -> {
                    InstaBoxSshConfig sshConfig =sshConfigMap.get(machine.getMachineId());
                    if (sshConfig == null) {
                        log.warn("SSH configuration not found for VM: {} ({})",  machine.getName(),machine.getMachineId());
                        return null;
                    }
                    String username = sshConfig.getUsername();
                    if (username == null || username.isBlank()) {
                        log.warn("Invalid SSH username for VM: {}", machine.getName());
                        return null;
                    }
                    return instabox(machine.getMachineId(), machine.getName(), username);
                })
                .filter(Objects::nonNull)
                .toList();

        log.info("Loaded {} SSH configurations out of {} Instabox machines", connections.size(), machines.size());
        return connections;
    }

    private SshConnectionDto instabox(String vmId, String vmName, String username) {

        return SshConnectionDto.builder()
                .vmId(vmId)
                .vmName(vmName)
                .provider("INSTABOX")
                .environment("DEV")
                .host("ssh.instabox.sh")
                .port(2222)
                .username(username)
                .authType(SshAuthType.NONE)
                .hostKeyVerification(HostKeyVerificationType.INSECURE)
                .tags(Set.of("linux","instabox","docker"))
                .metadata(Map.of("managedBy", "ssh-manager"))
                .build();
    }
}