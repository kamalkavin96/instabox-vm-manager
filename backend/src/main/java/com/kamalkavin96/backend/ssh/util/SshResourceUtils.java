package com.kamalkavin96.backend.ssh.util;

import lombok.extern.slf4j.Slf4j;

@Slf4j
public final class SshResourceUtils {

    private SshResourceUtils() {
    }

    public static void closeQuietly(AutoCloseable resource) {

        if (resource == null) {
            return;
        }

        try {
            resource.close();
        } catch (Exception exception) {
            log.debug(
                    "SSH resource cleanup failed: {}",
                    exception.getClass().getSimpleName()
            );
        }
    }
}