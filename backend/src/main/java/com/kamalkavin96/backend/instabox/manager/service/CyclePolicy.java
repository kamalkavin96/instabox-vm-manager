package com.kamalkavin96.backend.instabox.manager.service;

import java.util.Map;

/** Shared configuration and persisted phase contract; lifecycle execution belongs to the scheduler service. */
public final class CyclePolicy {
    private CyclePolicy() {}
    public static final int DEFAULT_RUN_MINUTES = 470;
    public static final int DEFAULT_PAUSE_SECONDS = 300;
    public static final String DEFAULT_NAME = "VM auto suspend & resume";
    public static final int MAX_MINUTES = 10080;
    public static final int MAX_SECONDS = MAX_MINUTES * 60;
    public static final int MAX_NAME_LENGTH = 80;
    public enum Phase { IDLE, SUSPEND_INTENT, VERIFY_SUSPEND, WAIT_RESUME, RESUME_INTENT, VERIFY_RESUME, REVIEW }

    public record Config(int runMinutes, int resumeDelaySeconds, String displayName) {
        public Config(int runMinutes, int resumeDelaySeconds) {
            this(runMinutes, resumeDelaySeconds, DEFAULT_NAME);
        }

        public Config {
            if (runMinutes < 1 || runMinutes > MAX_MINUTES)
                throw new IllegalArgumentException("Run duration must be 1 to 10080 minutes");
            if (resumeDelaySeconds < 1 || resumeDelaySeconds > MAX_SECONDS)
                throw new IllegalArgumentException("Resume delay must be 1 to 604800 seconds");
            if (displayName == null || displayName.isBlank() || displayName.strip().length() > MAX_NAME_LENGTH
                    || displayName.codePoints().anyMatch(Character::isISOControl))
                throw new IllegalArgumentException("Job name must contain 1 to 80 printable characters");
            displayName = displayName.strip();
        }

        /** Persisted v1 JSON used minutes. Convert it exactly; canonical v2 JSON uses seconds. */
        public static Config from(Map<String, Object> map) {
            int delay = DEFAULT_PAUSE_SECONDS;
            if (map.containsKey("resumeDelaySeconds")) {
                delay = integer(map, "resumeDelaySeconds", DEFAULT_PAUSE_SECONDS);
            } else if (map.containsKey("resumeDelayMinutes")) {
                int legacy = integer(map, "resumeDelayMinutes", DEFAULT_PAUSE_SECONDS / 60);
                if (legacy < 1 || legacy > MAX_MINUTES) throw new IllegalArgumentException("Invalid legacy resume delay");
                delay = legacy * 60;
            }
            Object name = map.getOrDefault("displayName", DEFAULT_NAME);
            if (!(name instanceof String text)) throw new IllegalArgumentException("Invalid job name");
            return new Config(integer(map, "runMinutes", DEFAULT_RUN_MINUTES), delay, text);
        }

        public Map<String, Object> map() {
            return Map.of("runMinutes", runMinutes, "resumeDelaySeconds", resumeDelaySeconds, "displayName", displayName);
        }
        private static int integer(Map<String, Object> map, String key, int fallback) {
            if (!map.containsKey(key)) return fallback;
            Object value = map.get(key);
            if (!(value instanceof Number n) || !Double.isFinite(n.doubleValue()) || n.doubleValue() != n.intValue())
                throw new IllegalArgumentException("Invalid duration: " + key);
            return n.intValue();
        }
    }

}
