package com.kamalkavin96.backend.ssh.executor;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

public final class CommandOutputReader {

    private CommandOutputReader() {
    }

    public static CapturedOutput read(
            InputStream input,
            int maxBytes) throws IOException {

        Buffer output = new Buffer(maxBytes);
        byte[] buffer = new byte[8192];
        int count;

        while ((count = input.read(buffer)) != -1) {
            output.append(buffer, 0, count);
        }

        return output.result();
    }

    public record CapturedOutput(
            String content,
            boolean truncated) {
    }

    public static final class Buffer {

        private final int maxBytes;
        private final ByteArrayOutputStream output;
        private boolean truncated;

        public Buffer(int maxBytes) {

            if (maxBytes < 1) {

                throw new IllegalArgumentException("Output limit must be positive");
            }

            this.maxBytes = maxBytes;
            this.output = new ByteArrayOutputStream(Math.min(maxBytes, 8192));
        }

        public void append(byte[] bytes, int offset, int length) {

            int remaining = maxBytes - output.size();
            int accepted = Math.min(remaining, length);

            if (accepted > 0) {
                output.write(bytes, offset, accepted);
            }

            if (accepted < length) {
                truncated = true;
            }
        }

        public void append(int value) {

            if (output.size() < maxBytes) {
                output.write(value);
            } else {
                truncated = true;
            }
        }

        public CapturedOutput result() {

            return new CapturedOutput(output.toString(StandardCharsets.UTF_8), truncated);
        }
    }
}