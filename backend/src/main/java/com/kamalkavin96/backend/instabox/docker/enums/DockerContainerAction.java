package com.kamalkavin96.backend.instabox.docker.enums;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum DockerContainerAction {

    START("start"),

    STOP("stop"),

    RESTART("restart"),

    PAUSE("pause"),

    UNPAUSE("unpause"),

    KILL("kill");

    private final String path;
}