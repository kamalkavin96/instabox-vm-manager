package com.kamalkavin96.backend.instabox.docker.enums;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum DockerApiEndpoint {

    INFO("/info"),

    VERSION("/version"),

    DISK_USAGE("/system/df"),

    CONTAINERS("/containers/json?all=true"),

    IMAGES("/images/json?all=true"),

    NETWORKS("/networks"),

    VOLUMES("/volumes");

    private final String path;
}