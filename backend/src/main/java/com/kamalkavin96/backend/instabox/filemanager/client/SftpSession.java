package com.kamalkavin96.backend.instabox.filemanager.client;

import java.io.IOException;
import java.util.concurrent.atomic.AtomicBoolean;

import net.schmizz.sshj.SSHClient;
import net.schmizz.sshj.sftp.SFTPClient;

import lombok.extern.slf4j.Slf4j;

@Slf4j
public final class SftpSession implements AutoCloseable {

    private final SSHClient sshClient;

    private final SFTPClient sftpClient;

    private final Runnable releaseConnection;

    private final AtomicBoolean closed =
            new AtomicBoolean(false);

    public SftpSession(
            SSHClient sshClient,
            SFTPClient sftpClient,
            Runnable releaseConnection) {

        this.sshClient = sshClient;

        this.sftpClient = sftpClient;

        this.releaseConnection = releaseConnection;
    }

    public SFTPClient client() {

        if (closed.get()) {

            throw new IllegalStateException(
                    "SFTP session is already closed");
        }

        return sftpClient;
    }

    @Override
    public void close() {

        if (!closed.compareAndSet(false, true)) {

            return;
        }

        try {

            try {

                sftpClient.close();

            } catch (IOException exception) {

                log.debug("Unable to close SFTP client");
            }

            try {

                sshClient.close();

            } catch (IOException exception) {

                log.debug("Unable to close SSH connection");
            }

        } finally {

            releaseConnection.run();
        }
    }
}