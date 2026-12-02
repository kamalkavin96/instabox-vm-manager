package com.kamalkavin96.backend.ssh.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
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

    @Min(60000)
    private Integer timeoutMs;

    @Builder.Default
    private boolean persistent = false;

}