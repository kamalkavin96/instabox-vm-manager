package com.kamalkavin96.backend.instabox.filemanager.properties;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import org.springframework.util.unit.DataSize;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "instabox.filemanager")
public class FileManagerProperties {

    private boolean enabled = true;

    private int connectionTimeoutMs = 10000;

    private int socketTimeoutMs = 60000;

    private int maxConcurrentConnections = 10;

    private int maxConcurrentConnectionsPerMachine = 3;

    private int maxDirectoryEntries = 20000;

    private int maxRecursiveEntries = 10000;

    private int maxRecursiveDepth = 64;

    private String knownHostsPath;

    private String rootPath = "/";

    private DataSize maxUploadSize = DataSize.ofGigabytes(1);

    private DataSize maxEditSize = DataSize.ofMegabytes(2);

    private DataSize maxPreviewSize = DataSize.ofMegabytes(10);
}