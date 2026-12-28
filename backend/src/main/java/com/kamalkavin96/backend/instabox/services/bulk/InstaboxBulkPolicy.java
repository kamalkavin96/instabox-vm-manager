package com.kamalkavin96.backend.instabox.services.bulk;

import java.util.Locale;
import java.util.Set;
import java.time.Instant;
import java.time.OffsetDateTime;

/** State policy for bulk lifecycle actions. Returns a reason to skip, or null. */
public final class InstaboxBulkPolicy {
    private InstaboxBulkPolicy() {}

    public static String normalize(String state) {
        if (state == null) return "unknown";
        String normalized = state.strip().toLowerCase(Locale.ROOT);
        return switch (normalized) {
            case "running", "ready", "active" -> "running";
            case "paused", "suspended" -> "suspended";
            case "" -> "unknown";
            default -> normalized;
        };
    }

    public static String skipReason(InstaboxBulkAction action, String state, String desired,
                                    OffsetDateTime cooldownUntil, Instant now) {
        if (action == InstaboxBulkAction.SYNC) return null;
        String current = normalize(state);
        String target = normalize(desired);
        if (Set.of("running", "stopped", "suspended").contains(target) && !target.equals(current))
            return "A different target state is already pending; sync before retrying.";
        String required = switch (action) {
            case START -> "stopped";
            case STOP, SUSPEND -> "running";
            case RESUME -> "suspended";
            case SYNC -> throw new IllegalStateException();
        };
        if (!required.equals(current)) return "Requires " + required + "; current state is " + current + ".";
        if ((action == InstaboxBulkAction.START || action == InstaboxBulkAction.RESUME)
                && cooldownUntil != null && cooldownUntil.toInstant().isAfter(now))
            return "Machine is cooling down until " + cooldownUntil + ".";
        return null;
    }
}
