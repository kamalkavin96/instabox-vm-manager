package com.kamalkavin96.backend.jobengine.core;

import com.kamalkavin96.backend.jobengine.enums.JobLogLevel;

import java.util.Map;

@FunctionalInterface
public interface JobLogger {

    void log(
            JobLogLevel level,
            String message,
            Map<String, Object> metadata);

    default void trace(String message) {

        log(JobLogLevel.TRACE, message, Map.of());
    }

    default void debug(String message) {

        log(JobLogLevel.DEBUG, message, Map.of());
    }

    default void info(String message) {

        log(JobLogLevel.INFO, message, Map.of());
    }

    default void warn(String message) {

        log(JobLogLevel.WARN, message, Map.of());
    }

    default void error(String message) {

        log(JobLogLevel.ERROR, message, Map.of());
    }

    default void info(
            String message,
            Map<String, Object> metadata) {

        log(JobLogLevel.INFO, message, metadata);
    }
}