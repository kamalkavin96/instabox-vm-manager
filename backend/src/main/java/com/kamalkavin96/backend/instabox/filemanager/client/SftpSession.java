package com.kamalkavin96.backend.instabox.filemanager.client;

import com.kamalkavin96.backend.ssh.sftp.SftpChannelLease;
import net.schmizz.sshj.sftp.SFTPClient;

/** Compatibility adapter: a lease no longer owns the underlying SSH client. */
public final class SftpSession implements AutoCloseable {
    private final SftpChannelLease lease;

    public SftpSession(SftpChannelLease lease) {
        this.lease = lease;
    }

    public SFTPClient client() {
        return lease.client();
    }

    public void markSuccessful() {
        lease.markSuccessful();
    }

    @Override
    public void close() {
        lease.close();
    }
}
