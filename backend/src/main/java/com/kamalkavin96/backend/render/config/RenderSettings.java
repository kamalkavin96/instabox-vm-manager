package com.kamalkavin96.backend.render.config;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
@Component
public class RenderSettings {
    @Value("${render.enabled:true}") public boolean enabled;
    @Value("${render.credentials.encryption-key:}") public String encryptionKey;
    @Value("${render.api.base-url:https://api.render.com/v1}") public String baseUrl;
    @Value("${render.api.timeout-seconds:30}") public int timeoutSeconds;
    @Value("${render.sync.enabled:true}") public boolean scheduled;
    @Value("${render.sync.concurrency:4}") public int concurrency;
    @Value("${render.webhook.enabled:false}") public boolean webhookEnabled;
    @Value("${render.webhook.public-base-url:}") public String publicBaseUrl;
}
