package com.kamalkavin96.backend.cloudflare.dto.request.zone;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import java.util.List;

public record CloudflareZoneUpdateRequest(

        Boolean paused,
        @Pattern(regexp = "full|partial|secondary|internal")
        String type,

        List<@NotBlank String> vanityNameServers
    ) {
        @AssertTrue(message = "Exactly one zone property must be updated")
        public boolean isValidUpdate() {
            int count = 0;
            if (paused != null) {
                count++;
            }
            if (type != null) {
                count++;
            }
            if (vanityNameServers != null) {
                count++;
            }
            return count == 1;
        }
}
