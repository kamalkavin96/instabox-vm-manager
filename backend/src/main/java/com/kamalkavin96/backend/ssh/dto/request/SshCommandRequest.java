package com.kamalkavin96.backend.ssh.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

import lombok.*;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SshCommandRequest {
    @NotBlank
    private String command;

    private String workingDirectory;

    @Min(1000)
    private Integer timeoutMs;

    @Builder.Default
    private boolean persistent = false;
}
