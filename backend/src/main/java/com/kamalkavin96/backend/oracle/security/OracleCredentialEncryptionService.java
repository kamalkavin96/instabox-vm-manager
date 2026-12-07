package com.kamalkavin96.backend.oracle.security;

import com.kamalkavin96.backend.oracle.properties.OracleSecurityProperties;

import org.springframework.stereotype.Service;

import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;

@Service
public class OracleCredentialEncryptionService {

    private static final String ALGORITHM =
            "AES/GCM/NoPadding";

    private static final int IV_LENGTH = 12;

    private static final int TAG_LENGTH = 128;

    private static final int KEY_LENGTH = 32;

    private static final String VERSION = "v1:";

    private final SecureRandom secureRandom =
            new SecureRandom();

    private final SecretKey secretKey;

    public OracleCredentialEncryptionService(
            OracleSecurityProperties properties
    ) {

        byte[] decodedKey;

        try {

            decodedKey = Base64.getDecoder()
                    .decode(properties.getEncryptionKey());

        } catch (IllegalArgumentException exception) {

            throw new IllegalStateException(
                    "Oracle encryption key must be valid Base64"
            );
        }

        if (decodedKey.length != KEY_LENGTH) {

            throw new IllegalStateException(
                    "Oracle encryption key must contain 32 bytes"
            );
        }

        this.secretKey =
                new SecretKeySpec(decodedKey, "AES");

        java.util.Arrays.fill(decodedKey, (byte) 0);
    }

    public String encrypt(String value) {

        if (value == null) {
            return null;
        }

        try {

            byte[] iv = new byte[IV_LENGTH];

            secureRandom.nextBytes(iv);

            Cipher cipher =
                    Cipher.getInstance(ALGORITHM);

            cipher.init(
                    Cipher.ENCRYPT_MODE,
                    secretKey,
                    new GCMParameterSpec(TAG_LENGTH, iv)
            );

            byte[] encrypted = cipher.doFinal(
                    value.getBytes(StandardCharsets.UTF_8)
            );

            byte[] combined = ByteBuffer

                    .allocate(iv.length + encrypted.length)

                    .put(iv)

                    .put(encrypted)

                    .array();

            return VERSION + Base64.getEncoder()
                    .encodeToString(combined);

        } catch (GeneralSecurityException exception) {

            throw new IllegalStateException(
                    "Oracle credential encryption failed",
                    exception
            );
        }
    }

    public String decrypt(String encryptedValue) {

        if (encryptedValue == null) {
            return null;
        }

        if (!encryptedValue.startsWith(VERSION)) {

            throw new IllegalStateException(
                    "Unsupported credential encryption version"
            );
        }

        try {

            byte[] combined = Base64.getDecoder()
                    .decode(
                            encryptedValue.substring(
                                    VERSION.length()
                            )
                    );

            if (combined.length < IV_LENGTH + 16) {

                throw new IllegalStateException(
                        "Invalid encrypted credential"
                );
            }

            ByteBuffer buffer =
                    ByteBuffer.wrap(combined);

            byte[] iv = new byte[IV_LENGTH];

            buffer.get(iv);

            byte[] encrypted =
                    new byte[buffer.remaining()];

            buffer.get(encrypted);

            Cipher cipher =
                    Cipher.getInstance(ALGORITHM);

            cipher.init(
                    Cipher.DECRYPT_MODE,
                    secretKey,
                    new GCMParameterSpec(TAG_LENGTH, iv)
            );

            return new String(
                    cipher.doFinal(encrypted),
                    StandardCharsets.UTF_8
            );

        } catch (GeneralSecurityException |
                 IllegalArgumentException exception) {

            throw new IllegalStateException(
                    "Oracle credential decryption failed",
                    exception
            );
        }
    }
}