package com.kamalkavin96.backend.oracle.config;

import com.kamalkavin96.backend.oracle.model.OracleCredentials;

import com.oracle.bmc.auth.AuthenticationDetailsProvider;
import com.oracle.bmc.auth.SimpleAuthenticationDetailsProvider;

import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;

@Component
public class OracleAuthenticationProviderFactory {

    public AuthenticationDetailsProvider create(
            OracleCredentials credentials
    ) {

        String privateKey = normalizePrivateKey(
                credentials.privateKey()
        );

        byte[] privateKeyBytes =
                privateKey.getBytes(
                        StandardCharsets.UTF_8
                );

        var builder =
                SimpleAuthenticationDetailsProvider

                        .builder()

                        .tenantId(
                                credentials.tenancyId()
                        )

                        .userId(
                                credentials.userId()
                        )

                        .fingerprint(
                                credentials.fingerprint()
                        )

                        .privateKeySupplier(
                                () -> new ByteArrayInputStream(
                                        privateKeyBytes
                                )
                        );

        if (credentials.passphrase() != null
                && !credentials.passphrase().isEmpty()) {

            builder.passphraseCharacters(
                    credentials.passphrase().toCharArray()
            );
        }

        return builder.build();
    }

    private String normalizePrivateKey(
            String privateKey
    ) {

        if (privateKey == null || privateKey.isBlank()) {

            throw new IllegalArgumentException(
                    "Oracle private key is required"
            );
        }

        String normalized = privateKey

                .replace("\\n", "\n")

                .replace("\r\n", "\n")

                .trim();

        if (!normalized.startsWith("-----BEGIN ")
                || !normalized.contains("PRIVATE KEY-----")
                || !normalized.contains("-----END ")) {

            throw new IllegalArgumentException(
                    "Invalid Oracle PEM private key"
            );
        }

        return normalized + "\n";
    }
}