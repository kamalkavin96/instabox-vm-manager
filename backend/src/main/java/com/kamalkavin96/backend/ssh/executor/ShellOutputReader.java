package com.kamalkavin96.backend.ssh.executor;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

public final class ShellOutputReader {

    private ShellOutputReader() {
    }

    public static CommandExecution read(
            InputStream input,
            String marker,
            int maxBytes) throws IOException {

        byte[] expected = ("\n" + marker + ":")
                .getBytes(StandardCharsets.UTF_8);

        var output = new CommandOutputReader.Buffer(maxBytes);

        int matched = 0;
        int value;

        while ((value = input.read()) != -1) {

            if (value == (expected[matched] & 0xff)) {

                matched++;

                if (matched == expected.length) {

                    int exitCode = readExitCode(input);

                    var captured = output.result();

                    return new CommandExecution(
                            captured.content(),
                            "",
                            exitCode,
                            false,
                            captured.truncated());
                }

                continue;
            }

            if (matched > 0) {

                output.append(expected, 0, matched);

                matched = 0;
            }

            if (value == (expected[0] & 0xff)) {

                matched = 1;

            } else {

                output.append(value);
            }
        }

        throw new IOException("Persistent shell closed before command completion");
    }

    private static int readExitCode(InputStream input)
            throws IOException {

        StringBuilder value = new StringBuilder();

        int next;

        while ((next = input.read()) != -1) {

            if (next == '\n') {

                try {
                    return Integer.parseInt(value.toString().trim());
                } catch (NumberFormatException exception) {
                    throw new IOException("Invalid shell exit code", exception);
                }
            }

            if (value.length() >= 12) {
                throw new IOException("Invalid shell completion marker");
            }

            value.append((char) next);
        }

        throw new IOException("Incomplete shell completion marker");
    }
}