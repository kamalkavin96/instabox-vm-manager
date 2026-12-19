package com.kamalkavin96.backend.instabox.terminal;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

/**
 * Decodes browser terminal input into the actual SSH PTY bytes.
 *
 * This helper is intentionally not an additional WebSocket handler.
 * Invoke it in the existing authenticated, per-session terminal handler,
 * before writing to the SSH shell input stream. No credentials are stored.
 */
public final class TerminalInputCodec {

    public static final int MAX_INPUT_CHARS = 16_384;
    public static final int MAX_INPUT_BYTES = 65_536;
    private static final int MAX_BASE64_CHARS = ((MAX_INPUT_BYTES + 2) / 3) * 4;

    private TerminalInputCodec() {
    }

    public static byte[] decode(String type, String data) {
        if (type == null || data == null) {
            throw new IllegalArgumentException("Missing terminal input type or data");
        }

        byte[] bytes = switch (type) {
            case "INPUT" -> decodeText(data);
            case "INPUT_BINARY" -> decodeBinary(data);
            default -> throw new IllegalArgumentException("Unsupported input type");
        };

        if (bytes.length > MAX_INPUT_BYTES) {
            throw new IllegalArgumentException("Terminal input too large");
        }
        return bytes;
    }

    private static byte[] decodeText(String data) {
        if (data.length() > MAX_INPUT_CHARS) {
            throw new IllegalArgumentException("Terminal input too large");
        }
        return data.getBytes(StandardCharsets.UTF_8);
    }

    private static byte[] decodeBinary(String data) {
        if (data.length() > MAX_BASE64_CHARS) {
            throw new IllegalArgumentException("Binary terminal input too large");
        }
        // Basic decoder rejects invalid Base64; never reinterpret decoded bytes as UTF-8.
        return Base64.getDecoder().decode(data);
    }
}
