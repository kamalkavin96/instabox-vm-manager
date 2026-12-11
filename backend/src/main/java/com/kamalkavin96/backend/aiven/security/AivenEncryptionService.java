package com.kamalkavin96.backend.aiven.security;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;

import javax.crypto.Cipher;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class AivenEncryptionService {

    private static final String ALGORITHM = "AES";
    private static final String TRANSFORMATION = "AES/GCM/NoPadding";
    private static final String VERSION_PREFIX = "v1:";
    private static final int KEY_LENGTH = 32;
    private static final int IV_LENGTH = 12;
    private static final int TAG_LENGTH = 128;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final SecretKey secretKey;

    public AivenEncryptionService(
            @Value("${aiven.security.encryption-key}") String encryptionKey) {

        byte[] decodedKey;
        try {
            decodedKey = Base64.getDecoder().decode(encryptionKey);
        } catch (IllegalArgumentException exception) {
            throw new IllegalStateException("Invalid Aiven encryption key format", exception);
        }

        if (decodedKey.length != KEY_LENGTH) {
            throw new IllegalStateException("Aiven encryption key must contain 32 bytes");}
        this.secretKey = new SecretKeySpec(decodedKey, ALGORITHM);
    }

    // =========================================================
    // ENCRYPT
    // =========================================================

    public String encrypt(String plainText) {

        if (plainText == null) {
            return null;
        }

        try {

            byte[] iv = new byte[IV_LENGTH];
            SECURE_RANDOM.nextBytes(iv);
            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(
                    Cipher.ENCRYPT_MODE,
                    secretKey,
                    new GCMParameterSpec(TAG_LENGTH, iv));
            byte[] encryptedBytes = cipher.doFinal(plainText.getBytes(StandardCharsets.UTF_8));
            byte[] combined = ByteBuffer
                    .allocate(iv.length + encryptedBytes.length)
                    .put(iv)
                    .put(encryptedBytes)
                    .array();

            return VERSION_PREFIX+ Base64.getEncoder().encodeToString(combined);
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException("Unable to encrypt Aiven credentials", exception);
        }
    }

    // =========================================================
    // DECRYPT
    // =========================================================

    public String decrypt(String encryptedText) {

        if (encryptedText == null) {
            return null;
        }

        if (!encryptedText.startsWith(VERSION_PREFIX)) {
            throw new IllegalArgumentException("Unsupported encrypted credential format");
        }

        try {

            byte[] combined = Base64.getDecoder().decode(encryptedText.substring(VERSION_PREFIX.length()));
            if (combined.length < IV_LENGTH + TAG_LENGTH / 8) {
                throw new IllegalArgumentException("Invalid encrypted credential length");
            }

            ByteBuffer buffer = ByteBuffer.wrap(combined);
            byte[] iv = new byte[IV_LENGTH];
            buffer.get(iv);
            byte[] encryptedBytes = new byte[buffer.remaining()];
            buffer.get(encryptedBytes);
            Cipher cipher = Cipher.getInstance(TRANSFORMATION);
            cipher.init(
                    Cipher.DECRYPT_MODE,
                    secretKey,
                    new GCMParameterSpec(TAG_LENGTH, iv));
            byte[] decryptedBytes = cipher.doFinal(encryptedBytes);
            return new String(decryptedBytes, StandardCharsets.UTF_8);
        } catch (
                GeneralSecurityException | IllegalArgumentException exception) {
            throw new IllegalStateException("Unable to decrypt Aiven credentials", exception);
        }
    }
}