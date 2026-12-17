package com.kamalkavin96.backend.mongodb.atlas.security;

import com.kamalkavin96.backend.mongodb.atlas.config.AtlasProperties;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasEncryptionException;

import org.springframework.stereotype.Service;

import javax.crypto.Cipher;
import javax.crypto.SecretKey;

import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;

import java.security.GeneralSecurityException;
import java.security.SecureRandom;

import java.util.Arrays;
import java.util.Base64;

@Service
public class AtlasEncryptionService {

    private static final String ALGORITHM = "AES";

    private static final String TRANSFORMATION = "AES/GCM/NoPadding";

    private static final String VERSION_PREFIX = "v1:";

    private static final int KEY_LENGTH_BYTES = 32;

    private static final int IV_LENGTH_BYTES = 12;

    private static final int TAG_LENGTH_BITS = 128;

    private static final int TAG_LENGTH_BYTES = TAG_LENGTH_BITS / 8;

    private static final byte[] VERSION_AAD = VERSION_PREFIX.getBytes(StandardCharsets.UTF_8);

    private final SecretKey secretKey;

    private final SecureRandom secureRandom = new SecureRandom();

    // Constructor

    public AtlasEncryptionService(
            AtlasProperties atlasProperties) {

        this.secretKey = initializeKey(
                atlasProperties
                        .getSecurity()
                        .getEncryptionKey());
    }

    // Initialize Encryption Key

    private SecretKey initializeKey(String configuredKey) {

        if (configuredKey == null
                || configuredKey.isBlank()) {

            throw new IllegalStateException(
                    "Atlas encryption key is not configured");
        }

        byte[] decodedKey;

        try {

            decodedKey = Base64.getDecoder()
                    .decode(configuredKey.trim());

        } catch (IllegalArgumentException exception) {

            throw new IllegalStateException(
                    "Atlas encryption key must be valid Base64");
        }

        try {

            if (decodedKey.length != KEY_LENGTH_BYTES) {

                throw new IllegalStateException(
                        "Atlas encryption key must contain exactly 32 bytes");
            }

            return new SecretKeySpec(
                    decodedKey,
                    ALGORITHM);

        } finally {

            Arrays.fill(decodedKey, (byte) 0);
        }
    }

    // Encrypt Plaintext

    public String encrypt(String plaintext) {

        if (plaintext == null) {

            return null;
        }

        byte[] plaintextBytes = plaintext.getBytes(StandardCharsets.UTF_8);

        try {

            byte[] iv = new byte[IV_LENGTH_BYTES];

            secureRandom.nextBytes(iv);

            Cipher cipher = Cipher.getInstance(
                    TRANSFORMATION);

            GCMParameterSpec parameterSpec = new GCMParameterSpec(
                    TAG_LENGTH_BITS,
                    iv);

            cipher.init(
                    Cipher.ENCRYPT_MODE,
                    secretKey,
                    parameterSpec);

            cipher.updateAAD(VERSION_AAD);

            byte[] encryptedBytes = cipher.doFinal(plaintextBytes);

            byte[] payload = ByteBuffer
                    .allocate(
                            iv.length
                                    + encryptedBytes.length)
                    .put(iv)
                    .put(encryptedBytes)
                    .array();

            return VERSION_PREFIX
                    + Base64.getEncoder()
                            .encodeToString(payload);

        } catch (GeneralSecurityException exception) {

            throw new AtlasEncryptionException(
                    "Unable to encrypt Atlas credentials",
                    exception);

        } finally {

            Arrays.fill(plaintextBytes, (byte) 0);
        }
    }

    // Decrypt Ciphertext

    public String decrypt(String encryptedValue) {

        if (encryptedValue == null) {

            return null;
        }

        if (!encryptedValue.startsWith(VERSION_PREFIX)) {

            throw new AtlasEncryptionException(
                    "Unsupported Atlas encrypted credential format");
        }

        byte[] decryptedBytes = null;

        try {

            String encodedPayload = encryptedValue.substring(
                    VERSION_PREFIX.length());

            byte[] payload = Base64.getDecoder()
                    .decode(encodedPayload);

            if (payload.length < IV_LENGTH_BYTES + TAG_LENGTH_BYTES) {

                throw new AtlasEncryptionException(
                        "Invalid Atlas encrypted credential payload");
            }

            ByteBuffer buffer = ByteBuffer.wrap(payload);

            byte[] iv = new byte[IV_LENGTH_BYTES];

            buffer.get(iv);

            byte[] encryptedBytes = new byte[buffer.remaining()];

            buffer.get(encryptedBytes);

            Cipher cipher = Cipher.getInstance(
                    TRANSFORMATION);

            GCMParameterSpec parameterSpec = new GCMParameterSpec(
                    TAG_LENGTH_BITS,
                    iv);

            cipher.init(
                    Cipher.DECRYPT_MODE,
                    secretKey,
                    parameterSpec);

            cipher.updateAAD(VERSION_AAD);

            decryptedBytes = cipher.doFinal(encryptedBytes);

            return new String(
                    decryptedBytes,
                    StandardCharsets.UTF_8);

        } catch (
                GeneralSecurityException
                | IllegalArgumentException exception) {

            throw new AtlasEncryptionException(
                    "Unable to decrypt Atlas credentials",
                    exception);

        } finally {

            if (decryptedBytes != null) {

                Arrays.fill(decryptedBytes, (byte) 0);
            }
        }
    }
}