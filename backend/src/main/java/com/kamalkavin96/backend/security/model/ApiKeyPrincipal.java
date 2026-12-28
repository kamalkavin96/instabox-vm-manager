package com.kamalkavin96.backend.security.model;

import java.security.Principal;
import java.util.Set;
import java.util.UUID;

public record ApiKeyPrincipal(UUID id, String subject, Set<ApiKeyScope> scopes) implements Principal {
    public ApiKeyPrincipal { scopes = Set.copyOf(scopes); }
    @Override public String getName() { return subject; }
}
