package com.kamalkavin96.backend.instabox.jobs.recreation;

import java.util.LinkedHashSet;
import java.util.Set;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import lombok.Getter;
import lombok.Setter;

@Component
@Getter
@Setter
@ConfigurationProperties(prefix = "instabox.recreation.ssh")
public class InstaboxRecreationSshProperties {

    private boolean enabled = false;

    private String trustedHost = "ssh.instabox.sh";

    private String privateKeyPath;

    private String knownHostsPath;

    private int connectTimeoutMs = 10000;

    private int socketTimeoutMs = 30000;

    private int verificationTimeoutMs = 10000;

    private int packageUpdateTimeoutMs = 120000;

    private int packageInstallTimeoutMs = 240000;

    private int pollingIntervalSeconds = 10;

    private Set<String> allowedPackages =
            new LinkedHashSet<>(Set.of(

                    "curl",
                    "wget",
                    "git",
                    "unzip",
                    "zip",
                    "jq",
                    "gnupg",
                    "ca-certificates",
                    "apt-transport-https",
                    "htop",
                    "nano",
                    "vim",
                    "net-tools",
                    "iputils-ping",
                    "dnsutils",
                    "build-essential",
                    "python3",
                    "python3-pip",
                    "python3-venv",
                    "openssh-client",
                    "rsync",
                    "tree",
                    "tmux",
                    "procps",
                    "lsof",
                    "ncdu",
                    "sqlite3",
                    "postgresql-client"
            ));
}