package com.kamalkavin96.backend.instabox.source;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.kamalkavin96.backend.instabox.entity.InstaBoxSshConfigEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.repository.InstaBoxSshConfigRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;

import com.kamalkavin96.backend.ssh.dto.request.SshConnectionDto;
import com.kamalkavin96.backend.ssh.enums.HostKeyVerificationType;
import com.kamalkavin96.backend.ssh.enums.SshAuthType;
import com.kamalkavin96.backend.ssh.source.VmSource;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class InstaboxVmSource implements VmSource {

    private final InstaboxMachineRepository machines;

    private final InstaBoxSshConfigRepository configs;

    @Value("${instabox.ssh.known-hosts-path:}")
    private String knownHosts;

    @Override
    @Transactional(readOnly = true)
    public List<SshConnectionDto> load() {

        List<InstaboxMachineEntity> allMachines =
                machines.findAll();

        if (allMachines.isEmpty()) {

            return List.of();
        }

        List<String> machineIds = allMachines.stream()
                .map(InstaboxMachineEntity::getMachineId)
                .toList();

        Map<String, InstaBoxSshConfigEntity> configsByMachineId =
                configs.findAllByMachineIdIn(machineIds)
                        .stream()
                        .collect(Collectors.toMap(
                                InstaBoxSshConfigEntity::getMachineId,
                                Function.identity()
                        ));

        List<SshConnectionDto> result = new ArrayList<>();

        for (InstaboxMachineEntity machine : allMachines) {

            InstaBoxSshConfigEntity config =
                    configsByMachineId.get(machine.getMachineId());

            if (!isValid(config)) {

                continue;
            }

            result.add(toConnection(machine, config));
        }

        return result;
    }

    private SshConnectionDto toConnection(
            InstaboxMachineEntity machine,
            InstaBoxSshConfigEntity config) {

        boolean hasPrivateKey =
                StringUtils.hasText(config.getSecretKeyCiphertext());

        return SshConnectionDto.builder()

                .vmId(machine.getMachineId())

                .vmName(
                        StringUtils.hasText(machine.getName())
                                ? machine.getName()
                                : machine.getMachineId()
                )

                .provider("INSTABOX")

                .organizationId(machine.getOrganizationId())

                .operatingSystem("Linux")

                .host(config.getHost())

                .port(config.getPort())

                .username(config.getUsername())

                .authType(
                        hasPrivateKey
                                ? SshAuthType.PUBLIC_KEY
                                : SshAuthType.NONE
                )

                .privateKeyContent(
                        hasPrivateKey
                                ? config.getSecretKeyCiphertext()
                                : null
                )

                .hostKeyVerification(
                        HostKeyVerificationType.KNOWN_HOSTS
                )

                .knownHostsPath(knownHosts)

                .enabled(true)

                .autoReconnect(true)

                .maxRetryAttempts(-1)

                .persistentShell(false)

                .build();
    }

    private boolean isValid(InstaBoxSshConfigEntity config) {

        return config != null

                && StringUtils.hasText(config.getHost())

                && StringUtils.hasText(config.getUsername())

                && config.getPort() != null

                && config.getPort() >= 1

                && config.getPort() <= 65535;
    }
}