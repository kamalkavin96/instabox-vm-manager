package com.kamalkavin96.backend.instabox.filemanager.client;

import net.schmizz.sshj.sftp.RemoteFile;
import net.schmizz.sshj.sftp.SFTPClient;

/** Conservative payload size, respecting channel packet sizes and SFTP overhead. */
public final class SftpTransferBuffers {
    private static final int MAX = 32 * 1024;

    private SftpTransferBuffers() {}

    public static int readSize(SFTPClient client) {
        return Math.min(MAX, Math.max(1, client.getSFTPEngine().getSubsystem().getLocalMaxPacketSize()));
    }

    public static int writeSize(SFTPClient client, RemoteFile file) {
        int payload = client.getSFTPEngine().getSubsystem().getRemoteMaxPacketSize()
                - file.getOutgoingPacketOverhead();
        return Math.min(MAX, Math.max(1, payload));
    }
}
