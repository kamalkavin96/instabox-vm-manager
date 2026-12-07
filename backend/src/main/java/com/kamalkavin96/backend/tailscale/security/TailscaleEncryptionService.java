package com.kamalkavin96.backend.tailscale.security;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.stereotype.Service;

import com.kamalkavin96.backend.tailscale.properties.TailscaleApiProperties;

@Service
public class TailscaleEncryptionService {

    private static final String ALGORITHM =
            "AES/GCM/NoPadding";

    private static final int IV_LENGTH = 12;

    private static final int TAG_LENGTH = 128;

    private final SecureRandom secureRandom =
            new SecureRandom();

    private final SecretKeySpec secretKey;

    public TailscaleEncryptionService(
            TailscaleApiProperties properties) {

        byte[] key = Base64.getDecoder()
                .decode(properties.getEncryptionKey());

        if (key.length != 32) {

            throw new IllegalArgumentException(
                    "Tailscale encryption key must be 32 bytes"
            );
        }

        this.secretKey =
                new SecretKeySpec(key, "AES");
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

            byte[] result = ByteBuffer
                    .allocate(iv.length + encrypted.length)
                    .put(iv)
                    .put(encrypted)
                    .array();

            return "v1:" + Base64.getEncoder()
                    .encodeToString(result);

        } catch (Exception exception) {

            throw new IllegalStateException(
                    "Unable to encrypt Tailscale credential"
            );
        }
    }

    public String decrypt(String value) {

        if (value == null) {
            return null;
        }

        try {

            if (!value.startsWith("v1:")) {

                throw new IllegalArgumentException(
                        "Unsupported encryption version"
                );
            }

            byte[] decoded = Base64.getDecoder()
                    .decode(value.substring(3));

            ByteBuffer buffer =
                    ByteBuffer.wrap(decoded);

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

        } catch (Exception exception) {

            throw new IllegalStateException(
                    "Unable to decrypt Tailscale credential"
            );
        }
    }
}