package com.kamalkavin96.backend.vercel.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class VercelSettings {
    @Value("${vercel.enabled:true}") public boolean enabled;
    @Value("${vercel.credentials.encryption-key:${VERCEL_ENCRYPTION_KEY:}}") public String encryptionKey;
    @Value("${vercel.api.timeout-seconds:30}") public int timeoutSeconds;
    @Value("${vercel.sync.enabled:false}") public boolean scheduled;
}
