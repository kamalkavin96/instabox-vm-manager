package com.kamalkavin96.backend.oracle.services;

import com.kamalkavin96.backend.oracle.entity.OracleTenancyEntity;
import com.kamalkavin96.backend.oracle.model.OracleCredentials;
import com.kamalkavin96.backend.oracle.repository.OracleTenancyRepository;
import com.kamalkavin96.backend.oracle.security.OracleCredentialEncryptionService;

import com.oracle.bmc.Region;
import com.oracle.bmc.auth.AuthenticationDetailsProvider;
import com.oracle.bmc.auth.SimpleAuthenticationDetailsProvider;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;

@Service
@RequiredArgsConstructor
public class OracleCredentialService {

    private final OracleTenancyRepository tenancyRepository;

    private final OracleCredentialEncryptionService encryptionService;

    // --------------------------------------------------
    // Get Decrypted Credentials
    // --------------------------------------------------

    @Transactional(readOnly = true)
    public OracleCredentials getCredentials(String tenancyId) {

        OracleTenancyEntity entity = tenancyRepository
                .findByTenancyId(tenancyId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Oracle tenancy not found"
                        )
                );

        return toCredentials(entity);
    }

    // --------------------------------------------------
    // Get Authentication Provider
    // --------------------------------------------------

    public AuthenticationDetailsProvider getAuthenticationProvider(
            String tenancyId) {

        OracleCredentials credentials = getCredentials(tenancyId);

        return createAuthenticationProvider(credentials);
    }

    // --------------------------------------------------
    // Create Authentication Provider
    // --------------------------------------------------

    public AuthenticationDetailsProvider createAuthenticationProvider(
            OracleCredentials credentials) {

        SimpleAuthenticationDetailsProvider.SimpleAuthenticationDetailsProviderBuilder builder =
                SimpleAuthenticationDetailsProvider.builder()
                        .tenantId(credentials.tenancyId())
                        .userId(credentials.userId())
                        .fingerprint(credentials.fingerprint())
                        .region(
                                Region.fromRegionId(credentials.region())
                        )
                        .privateKeySupplier(() ->
                                new ByteArrayInputStream(
                                        credentials.privateKey()
                                                .getBytes(StandardCharsets.UTF_8)
                                )
                        );

        if (credentials.passphrase() != null
                && !credentials.passphrase().isEmpty()) {

            builder.passPhrase(credentials.passphrase());
        }

        return builder.build();
    }

    // --------------------------------------------------
    // Convert Entity to Decrypted Credentials
    // --------------------------------------------------

    public OracleCredentials toCredentials(
            OracleTenancyEntity entity) {

        return new OracleCredentials(

                entity.getTenancyId(),

                entity.getUserId(),

                entity.getFingerprint(),

                entity.getRegion(),

                encryptionService.decrypt(
                        entity.getEncryptedPrivateKey()
                ),

                entity.getEncryptedPassphrase() == null
                        ? null
                        : encryptionService.decrypt(
                                entity.getEncryptedPassphrase()
                        )
        );
    }
}