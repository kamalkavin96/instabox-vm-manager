package com.kamalkavin96.backend.ssh.dto;

import java.time.Instant;

public record SshEventDto(Instant at, String type, String message) {
}
