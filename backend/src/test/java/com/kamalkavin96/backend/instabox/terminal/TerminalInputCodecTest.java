package com.kamalkavin96.backend.instabox.terminal;

import org.junit.jupiter.api.Test;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

import static org.junit.jupiter.api.Assertions.*;

class TerminalInputCodecTest {

    @Test
    void retainsUtf8TextAndSgrReports() {
        var data = "தமிழ்\r\u001b[<0;158;32M";
        assertArrayEquals(data.getBytes(StandardCharsets.UTF_8),
                TerminalInputCodec.decode("INPUT", data));
    }

    @Test
    void preservesLegacyMouseHighBytesExactly() {
        byte[] mouse = {27, 91, 77, 32, (byte) 190, 64};
        String encoded = Base64.getEncoder().encodeToString(mouse);
        assertArrayEquals(mouse, TerminalInputCodec.decode("INPUT_BINARY", encoded));
    }

    @Test
    void rejectsMalformedInput() {
        assertThrows(IllegalArgumentException.class, () -> TerminalInputCodec.decode("INPUT_BINARY", "%%%"));
        assertThrows(IllegalArgumentException.class, () -> TerminalInputCodec.decode("RESIZE", ""));
        assertThrows(IllegalArgumentException.class, () -> TerminalInputCodec.decode("INPUT", null));
        assertThrows(IllegalArgumentException.class,
                () -> TerminalInputCodec.decode("INPUT", "x".repeat(TerminalInputCodec.MAX_INPUT_CHARS + 1)));
        assertThrows(IllegalArgumentException.class,
                () -> TerminalInputCodec.decode("INPUT_BINARY",
                        Base64.getEncoder().encodeToString(new byte[TerminalInputCodec.MAX_INPUT_BYTES + 1])));
    }
}
