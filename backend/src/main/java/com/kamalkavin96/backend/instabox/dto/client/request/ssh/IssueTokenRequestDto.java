package com.kamalkavin96.backend.instabox.dto.client.request.ssh;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class IssueTokenRequestDto {

    private String name;
    private Long ttlSeconds = null;
    private Boolean noExpiry = true;
    private Boolean background = false;

}
