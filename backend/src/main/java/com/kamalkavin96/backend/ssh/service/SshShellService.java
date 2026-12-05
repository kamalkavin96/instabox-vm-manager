package com.kamalkavin96.backend.ssh.service;

import com.kamalkavin96.backend.ssh.connection.SshConnectionRegistry;
import com.kamalkavin96.backend.ssh.dto.response.ShellStatusDto;
import com.kamalkavin96.backend.ssh.exception.VmBusyException;
import com.kamalkavin96.backend.ssh.mapper.SshStatusMapper;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;

import java.io.IOException;

@Service
@RequiredArgsConstructor
public class SshShellService {

    private final SshConnectionRegistry registry;
    private final SshStatusMapper mapper;

    public ShellStatusDto getStatus(String vmId) {

        return mapper.toShellStatus(
                registry.require(vmId).snapshot()
        );
    }

    public ShellStatusDto restart(String vmId)
            throws IOException {

        var connection = registry.require(vmId);

        var session = connection.requireSession();

        var shell = session.persistentShell();

        shell.reset();

        boolean acquired = false;

        try {

            acquired = shell.acquire(
                    connection.config()
                            .timeout()
                            .connectTimeoutMs()
            );

            if (!acquired) {

                throw new VmBusyException(
                        "Persistent shell is busy"
                );
            }

            shell.getOrOpen(shell.generation());

            return mapper.toShellStatus(
                    connection.snapshot()
            );

        } catch (InterruptedException exception) {

            Thread.currentThread().interrupt();

            throw new IOException(
                    "Shell restart interrupted",
                    exception
            );

        } finally {

            if (acquired) {
                shell.release();
            }
        }
    }

    public ShellStatusDto close(String vmId) {

        var connection = registry.require(vmId);

        var session = connection.currentSession();

        if (session != null) {

            session.persistentShell().reset();
        }

        return mapper.toShellStatus(
                connection.snapshot()
        );
    }
}