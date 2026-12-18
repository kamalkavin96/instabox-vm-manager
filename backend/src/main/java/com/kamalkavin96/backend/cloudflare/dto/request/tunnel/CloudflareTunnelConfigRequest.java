package com.kamalkavin96.backend.cloudflare.dto.request.tunnel;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.Map;

public record CloudflareTunnelConfigRequest(

        @NotNull
        @Valid
        Config config
    ) {
        public record Config(

                @NotEmpty
                List<@NotNull @Valid Ingress> ingress,

                Map<String, Object> originRequest
            ) {}

        public record Ingress(

                String hostname,
                String path,
                @NotBlank
                String service,

                Map<String, Object> originRequest
            ) {}
}
