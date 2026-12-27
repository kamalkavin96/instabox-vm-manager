package com.kamalkavin96.backend.security.service;

import java.util.List;
import com.kamalkavin96.backend.security.config.AuthProperties;
import com.kamalkavin96.backend.security.repository.OwnerRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Service;

@Service
public class GoogleOwnerService implements OAuth2UserService<OidcUserRequest, OidcUser> {
    private final AuthProperties properties;
    private final OwnerRepository owners;

    public GoogleOwnerService(AuthProperties properties, OwnerRepository owners) {
        this.properties = properties;
        this.owners = owners;
    }

    @Override
    public OidcUser loadUser(OidcUserRequest request) {
        // Spring Security has already verified ID-token signature, issuer, audience,
        // expiry, nonce and authorization-request state. Use signed claims only.
        var token = request.getIdToken();
        String subject = token.getSubject();
        String email = token.getEmail();
        if (!"google".equals(request.getClientRegistration().getRegistrationId())
                || !Boolean.TRUE.equals(token.getEmailVerified())
                || !properties.allows(email, subject)) {
            throw denied();
        }
        String name = token.getFullName();
        if (name == null || name.isBlank()) name = properties.email();
        if (name.length() > 255) name = name.substring(0, 255);
        if (!owners.bind(subject, properties.email(), name)) throw denied();
        return new DefaultOidcUser(List.of(new SimpleGrantedAuthority("ROLE_ADMIN")), token, "sub");
    }

    public boolean allowed(OidcUser user) {
        return Boolean.TRUE.equals(user.getEmailVerified())
                && properties.allows(user.getEmail(), user.getSubject());
    }

    private OAuth2AuthenticationException denied() {
        return new OAuth2AuthenticationException(new OAuth2Error("account_not_allowed"));
    }
}
