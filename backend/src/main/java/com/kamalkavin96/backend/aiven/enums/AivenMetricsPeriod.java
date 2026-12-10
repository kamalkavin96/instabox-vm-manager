package com.kamalkavin96.backend.aiven.enums;

import com.fasterxml.jackson.annotation.JsonValue;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;
import java.util.Locale;

public enum AivenMetricsPeriod {

    HOUR("hour"),

    DAY("day"),

    WEEK("week"),

    MONTH("month"),

    YEAR("year");

    private final String value;

    AivenMetricsPeriod(String value) {

        this.value = value;
    }

    @JsonValue
    public String getValue() {

        return value;
    }

    public static AivenMetricsPeriod from(String value) {

        if (value == null || value.isBlank()) {

            return HOUR;
        }

        String normalized = value.trim().toLowerCase(Locale.ROOT);

        return Arrays.stream(values())

                .filter(period -> period.value.equals(normalized))

                .findFirst()

                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid metrics period. Supported values: "
                                + "hour, day, week, month, year"));
    }
}