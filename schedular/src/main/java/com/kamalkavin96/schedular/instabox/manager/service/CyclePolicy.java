package com.kamalkavin96.schedular.instabox.manager.service;

import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/** Pure lifecycle state machine. A scheduled job never starts an unrelated stopped/suspended VM. */
public final class CyclePolicy {
    private CyclePolicy() {}
    public static final int DEFAULT_RUN_MINUTES = 470;
    public static final int DEFAULT_PAUSE_SECONDS = 300;
    public static final String DEFAULT_NAME = "VM auto suspend & resume";
    public static final int MAX_MINUTES = 10080;
    public static final int MAX_SECONDS = MAX_MINUTES * 60;
    public static final int MAX_NAME_LENGTH = 80;
    public enum Phase { IDLE, SUSPEND_INTENT, VERIFY_SUSPEND, WAIT_RESUME, RESUME_INTENT, VERIFY_RESUME, REVIEW }
    public enum Step { WAIT, SUSPEND, CONFIRM_SUSPEND, RESUME, CONFIRM_RESUME, EXTERNAL_RESUME, REVIEW }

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

    public record Live(String state, String desiredState, Instant runStartedAt, Instant cooldownUntil,
                       Boolean runtimeReady, Boolean vault, String operationId) {}
    public record Tracking(Phase phase, Instant phaseSince, Instant cycleRunStart, Instant lastCycledRunStart,
                           Instant lastSuspendedAt, String pendingOperationId, String suspendOperationId) {}
    public record Decision(Step step, Instant nextCheckAt, Instant suspendAt, Instant resumeAt, String message) {}

    public static Decision decide(Config config, Tracking tracking, Live live, Instant now) {
        String state = normalize(live.state());
        String desired = normalize(live.desiredState());
        boolean conflicting = Set.of("running", "stopped", "suspended").contains(desired) && !desired.equals(state);
        boolean transitional = Set.of("starting","stopping","suspending","resuming","creating","pending").contains(state);
        Instant cooldown = live.cooldownUntil();
        Phase phase = tracking.phase();
        if (phase == Phase.REVIEW) return review("Manual review required.");
        if (phase == Phase.SUSPEND_INTENT || phase == Phase.RESUME_INTENT)
            return review("Previous request outcome was not acknowledged; no automatic retry.");

        if (phase == Phase.IDLE) {
            if (!state.equals("running") || conflicting || Boolean.FALSE.equals(live.runtimeReady()))
                return waitAt(now.plusSeconds(300), null, null, "Waiting for a stable running VM.");
            Instant started = live.runStartedAt();
            if (started == null || started.isAfter(now))
                return waitAt(now.plusSeconds(300), null, null, "Provider run start time unavailable; no action taken.");
            if (tracking.lastCycledRunStart() != null && !started.isAfter(tracking.lastCycledRunStart()))
                return waitAt(now.plusSeconds(300), null, null, "Waiting for a new provider run start time; previous run already cycled.");
            Instant due = later(started.plusSeconds(config.runMinutes() * 60L), cooldown);
            if (due.isAfter(now)) return waitAt(due, due, null, "Suspend scheduled from the provider run start.");
            return new Decision(Step.SUSPEND, now, due, null, "Automatic suspend is due.");
        }

        if (phase == Phase.VERIFY_SUSPEND) {
            if (state.equals("suspended") && !conflicting) {
                if (differentOperation(tracking.pendingOperationId(), live.operationId()))
                    return review("Provider operation changed while confirming suspend.");
                Instant due = later(now.plusSeconds(config.resumeDelaySeconds()), cooldown);
                return new Decision(Step.CONFIRM_SUSPEND, due, null, due, "Suspend confirmed; waiting for resume interval and cooldown.");
            }
            if (state.equals("stopped") || failed(state) || verificationExpired(tracking, now))
                return review("Suspend could not be confirmed; automatic resume withheld.");
            return waitAt(now.plusSeconds(suspendVerificationSeconds(config, tracking.phaseSince(), now)), null, null, "Awaiting provider suspend confirmation.");
        }

        if (phase == Phase.WAIT_RESUME) {
            if (state.equals("running") && !conflicting)
                return new Decision(Step.EXTERNAL_RESUME, now.plusSeconds(1), null, null, "VM was resumed outside this job; starting a new observation.");
            if (differentOperation(tracking.suspendOperationId(), live.operationId()))
                return review("Provider operation changed after automatic suspend.");
            if (state.equals("stopped") || failed(state))
                return review("VM no longer suspended by this job; automatic resume withheld.");
            if (!state.equals("suspended") || transitional || conflicting)
                return waitAt(now.plusSeconds(60), null, null, "Waiting for a stable suspended VM.");
            if (tracking.lastSuspendedAt() == null) return review("No confirmed automatic suspend timestamp.");
            Instant due = later(tracking.lastSuspendedAt().plusSeconds(config.resumeDelaySeconds()), cooldown);
            if (due.isAfter(now)) return waitAt(due, null, due, "Waiting for resume interval and provider cooldown.");
            if (live.vault() == null) return review("Live vault setting unavailable; resume manually.");
            return new Decision(Step.RESUME, now, null, due, "Automatic resume is due.");
        }

        if (phase == Phase.VERIFY_RESUME) {
            if (state.equals("running") && !conflicting && !Boolean.FALSE.equals(live.runtimeReady())) {
                if (differentOperation(tracking.pendingOperationId(), live.operationId()))
                    return review("Provider operation changed while confirming resume.");
                return new Decision(Step.CONFIRM_RESUME, now.plusSeconds(1), null, null, "Resume confirmed by provider.");
            }
            if (state.equals("stopped") || failed(state) || verificationExpired(tracking, now))
                return review("Resume could not be confirmed; no automatic retry.");
            return waitAt(now.plusSeconds(15), null, null, "Awaiting provider resume confirmation.");
        }
        return review("Unrecognized tracking phase.");
    }

    /** Fast first confirmation for short delays, then back off while the provider transitions. */
    public static int firstSuspendVerificationSeconds(Config config) {
        return Math.min(15, config.resumeDelaySeconds());
    }

    public static int suspendVerificationSeconds(Config config, Instant since, Instant now) {
        long elapsed = since == null ? 30 : java.time.Duration.between(since, now).getSeconds();
        int ramp = elapsed < 5 ? 1 : elapsed < 30 ? 3 : 15;
        return Math.max(firstSuspendVerificationSeconds(config), ramp);
    }

    public static boolean verificationExpired(Tracking tracking, Instant now) {
        return tracking.phaseSince() == null || !tracking.phaseSince().plusSeconds(300).isAfter(now);
    }

    private static boolean differentOperation(String expected, String observed) {
        return expected != null && !expected.isBlank() && observed != null && !observed.isBlank() && !Objects.equals(expected, observed);
    }
    private static boolean failed(String state) { return Set.of("failed","error","oom","destroyed","deleted").contains(state); }
    private static Instant later(Instant value, Instant other) { return other != null && other.isAfter(value) ? other : value; }
    private static Decision waitAt(Instant at, Instant suspend, Instant resume, String message) {
        return new Decision(Step.WAIT, at, suspend, resume, message);
    }
    private static Decision review(String message) { return new Decision(Step.REVIEW, null, null, null, message); }
    private static String normalize(String value) {
        String state = value == null ? "" : value.strip().toLowerCase(Locale.ROOT);
        return switch (state) {
            case "ready", "active" -> "running";
            case "paused" -> "suspended";
            default -> state;
        };
    }
}
