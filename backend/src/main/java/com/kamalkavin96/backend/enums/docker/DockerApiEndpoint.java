package com.kamalkavin96.backend.enums.docker;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum DockerApiEndpoint {

    CONTAINERS("/containers/json?all=true"),
    IMAGES("/images/json?all=true"),
    NETWORKS("/networks"),
    VOLUMES("/volumes");

    private final String path;

    public String getCommand() {
        return "sudo -n curl --fail -sS --max-time 10 "
                + "--unix-socket /var/run/docker.sock "
                + "'http://localhost" + path + "'";
    }
}