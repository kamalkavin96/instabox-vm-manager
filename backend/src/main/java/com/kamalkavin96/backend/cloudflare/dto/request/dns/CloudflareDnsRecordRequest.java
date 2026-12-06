package com.kamalkavin96.backend.cloudflare.dto.request.dns;

import java.util.List;
import java.util.Map;

public record CloudflareDnsRecordRequest(

        String type,

        String name,

        String content,

        Integer ttl,

        Boolean proxied,

        Integer priority,

        String comment,

        List<String> tags,

        Map<String, Object> data,

        Map<String, Object> settings

) {
}