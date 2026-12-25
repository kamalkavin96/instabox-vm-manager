package com.kamalkavin96.backend.tools.apps.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import java.util.Set;

/** Exact operator-approved URLs, not a user-editable host/network proxy. */
@Component
public class ToolAppHealthPolicy {
    private final Set<String> allowed;
    public ToolAppHealthPolicy(@Value("${tools.health.allowed-urls:${TOOLS_HEALTH_ALLOWED_URLS:}}") String allowedUrls) {
        allowed=ToolAppValidation.approvedUrls(allowedUrls);
    }
    public boolean allowed(String url) {return url!=null&&allowed.contains(url);}
    public Set<String> allowedUrls(){return allowed;}
}
