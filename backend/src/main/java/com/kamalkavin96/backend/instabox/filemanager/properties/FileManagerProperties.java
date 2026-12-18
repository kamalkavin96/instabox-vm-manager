package com.kamalkavin96.backend.instabox.filemanager.properties;

import lombok.Getter;
import lombok.Setter;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import org.springframework.util.unit.DataSize;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "instabox.filemanager")
public class FileManagerProperties {
    private boolean enabled = true;
    private int connectionTimeoutMs = 10000;
    private int socketTimeoutMs = 60000;
    // Retained for source/config compatibility; limits now live under ssh.sftp.
    @Deprecated
    private int maxConcurrentConnections = 10;
    @Deprecated
    private int maxConcurrentConnectionsPerMachine = 3;
    private int readAheadRequests = 16;
    private int maxPendingWrites = 16;
    private int maxDirectoryEntries = 20000;
    private int maxRecursiveEntries = 10000;
    private int maxRecursiveDepth = 64;
    private String knownHostsPath;
    private String rootPath = "/";
    private DataSize maxUploadSize = DataSize.ofGigabytes(1);
    private DataSize maxEditSize = DataSize.ofMegabytes(2);
    private DataSize maxPreviewSize = DataSize.ofMegabytes(10);
}
