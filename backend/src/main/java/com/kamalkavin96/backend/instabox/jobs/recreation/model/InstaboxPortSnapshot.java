package com.kamalkavin96.backend.instabox.jobs.recreation.model;

public record InstaboxPortSnapshot(

        String oldPortId,

        Integer portNumber,

        String portName,

        String protocol,

        String access

) {

    public InstaboxPortSnapshot {

        if (portNumber == null
                || portNumber < 1
                || portNumber > 65535) {

            throw new IllegalArgumentException(
                    "Invalid port number");
        }

        if (portName == null
                || portName.isBlank()) {

            throw new IllegalArgumentException(
                    "Port name is required");
        }
    }
}