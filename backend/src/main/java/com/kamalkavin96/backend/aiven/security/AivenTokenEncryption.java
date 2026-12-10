package com.kamalkavin96.backend.aiven.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

@Component
public class AivenTokenEncryption {

    private static final String ALGORITHM = "AES/GCM/NoPadding";

    private static final int IV_LENGTH = 12;

    private static final int TAG_LENGTH = 128;

    private static final String VERSION_PREFIX = "v1:";

    private final SecretKeySpec encryptionKey;

    private final SecretKeySpec fingerprintKey;

    private final SecureRandom secureRandom = new SecureRandom();

    public AivenTokenEncryption(
            @Value("${aiven.security.encryption-key}") String configuredKey) {

        byte[] key = Base64.getDecoder()
                .decode(configuredKey);

        if (key.length != 32) {
            throw new IllegalArgumentException(
                    "Aiven encryption key must contain 32 bytes");
        }

        this.encryptionKey = new SecretKeySpec(key, "AES");

        this.fingerprintKey = new SecretKeySpec(
                deriveFingerprintKey(key),
                "HmacSHA256");
    }

    public String encrypt(String token) {

        try {

            byte[] iv = new byte[IV_LENGTH];

            secureRandom.nextBytes(iv);

            Cipher cipher = Cipher.getInstance(ALGORITHM);

            cipher.init(
                    Cipher.ENCRYPT_MODE,
                    encryptionKey,
                    new GCMParameterSpec(TAG_LENGTH, iv));

            byte[] encrypted = cipher.doFinal(
                    token.getBytes(StandardCharsets.UTF_8));

            byte[] result = ByteBuffer
                    .allocate(iv.length + encrypted.length)
                    .put(iv)
                    .put(encrypted)
                    .array();

            return VERSION_PREFIX +
                    Base64.getEncoder().encodeToString(result);

        } catch (GeneralSecurityException exception) {

            throw new IllegalStateException(
                    "Unable to encrypt Aiven API token",
                    exception);
        }
    }

    public String decrypt(String ciphertext) {

        if (ciphertext == null ||
                !ciphertext.startsWith(VERSION_PREFIX)) {

            throw new IllegalStateException(
                    "Unsupported Aiven token encryption format");
        }

        try {

            byte[] decoded = Base64.getDecoder()
                    .decode(ciphertext.substring(
                            VERSION_PREFIX.length()));

            if (decoded.length < IV_LENGTH + 16) {

                throw new IllegalStateException(
                        "Invalid encrypted Aiven token");
            }

            ByteBuffer buffer = ByteBuffer.wrap(decoded);

            byte[] iv = new byte[IV_LENGTH];

            buffer.get(iv);

            byte[] encrypted = new byte[buffer.remaining()];

            buffer.get(encrypted);

            Cipher cipher = Cipher.getInstance(ALGORITHM);

            cipher.init(
                    Cipher.DECRYPT_MODE,
                    encryptionKey,
                    new GCMParameterSpec(TAG_LENGTH, iv));

            return new String(
                    cipher.doFinal(encrypted),
                    StandardCharsets.UTF_8);

        } catch (GeneralSecurityException | IllegalArgumentException exception) {

            throw new IllegalStateException(
                    "Unable to decrypt Aiven API token",
                    exception);
        }
    }

    public String fingerprint(String token) {

        try {

            Mac mac = Mac.getInstance("HmacSHA256");

            mac.init(fingerprintKey);

            return HexFormat.of().formatHex(
                    mac.doFinal(
                            token.getBytes(StandardCharsets.UTF_8)));

        } catch (GeneralSecurityException exception) {

            throw new IllegalStateException(
                    "Unable to fingerprint Aiven API token",
                    exception);
        }
    }

    private static byte[] deriveFingerprintKey(byte[] key) {

        try {

            Mac mac = Mac.getInstance("HmacSHA256");

            mac.init(
                    new SecretKeySpec(key, "HmacSHA256"));

            return mac.doFinal(
                    "aiven-credential-fingerprint-v1"
                            .getBytes(StandardCharsets.UTF_8));

        } catch (GeneralSecurityException exception) {

            throw new IllegalStateException(
                    "Unable to initialize Aiven encryption",
                    exception);
        }
    }
}