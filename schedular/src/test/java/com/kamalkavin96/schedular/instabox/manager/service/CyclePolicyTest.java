package com.kamalkavin96.schedular.instabox.manager.service;

import org.junit.jupiter.api.Test;
import java.time.Instant;
import java.util.Map;
import static com.kamalkavin96.schedular.instabox.manager.service.CyclePolicy.*;
import static com.kamalkavin96.schedular.instabox.manager.service.CyclePolicy.Phase.*;
import static com.kamalkavin96.schedular.instabox.manager.service.CyclePolicy.Step.*;
import static org.junit.jupiter.api.Assertions.*;

class CyclePolicyTest {
    private static final Instant START = Instant.parse("2026-01-01T00:00:00Z");
    private static final Instant DUE = START.plusSeconds(470 * 60L);
    private static final Config CONFIG = new Config(470, 300);

    private Tracking idle(Instant done) { return new Tracking(IDLE, START, null, done, null, null, null); }
    private Live live(String state, Instant start, Instant cooldown) {
        return new Live(state, state, start, cooldown, true, true, null);
    }

    @Test void runtimeIsAnchoredToProviderStart() {
        var before = decide(CONFIG, idle(null), live("running", START, null), DUE.minusSeconds(1));
        assertEquals(WAIT, before.step());
        assertEquals(DUE, before.suspendAt());
        assertEquals(SUSPEND, decide(CONFIG, idle(null), live("running", START, null), DUE).step());
    }
    @Test void cooldownWinsOverConfiguredTime() {
        Instant later = DUE.plusSeconds(180);
        var decision = decide(CONFIG, idle(null), live("running", START, later), DUE);
        assertEquals(WAIT, decision.step());
        assertEquals(later, decision.nextCheckAt());
    }
    @Test void manuallySuspendedAndUnknownRunAreNeverAdopted() {
        assertEquals(WAIT, decide(CONFIG, idle(null), live("suspended", START, null), DUE).step());
        assertEquals(WAIT, decide(CONFIG, idle(null), live("stopped", START, null), DUE).step());
        assertEquals(WAIT, decide(CONFIG, idle(null), live("running", null, null), DUE).step());
    }
    @Test void alreadyCycledRunDoesNotLoop() {
        assertEquals(WAIT, decide(CONFIG, idle(START), live("running", START, null), DUE.plusSeconds(600)).step());
        assertEquals(WAIT, decide(CONFIG, idle(START), live("running", START.minusSeconds(1), null), DUE.plusSeconds(600)).step());
        assertEquals(SUSPEND, decide(CONFIG, idle(START), live("running", START.plusSeconds(1), null), DUE.plusSeconds(600)).step());
    }
    @Test void suspendMustBeConfirmedBeforeResumeIsScheduled() {
        var verify = new Tracking(VERIFY_SUSPEND, DUE, START, null, null, "op1", null);
        assertEquals(WAIT, decide(CONFIG, verify, live("suspending", START, null), DUE.plusSeconds(15)).step());
        var suspended = new Live("suspended", "suspended", START, DUE.plusSeconds(600), false, true, "op1");
        var confirmed = decide(CONFIG, verify, suspended, DUE.plusSeconds(30));
        assertEquals(CONFIRM_SUSPEND, confirmed.step());
        assertEquals(DUE.plusSeconds(600), confirmed.resumeAt());
    }
    @Test void pauseAndCooldownBothMustExpire() {
        Instant suspendedAt = DUE.plusSeconds(30);
        var wait = new Tracking(WAIT_RESUME, suspendedAt, START, null, suspendedAt, null, "op1");
        Instant cooldown = suspendedAt.plusSeconds(600);
        var suspended = new Live("paused", "suspended", START, cooldown, false, true, "op1");
        assertEquals(WAIT, decide(CONFIG, wait, suspended, suspendedAt.plusSeconds(299)).step());
        assertEquals(WAIT, decide(CONFIG, wait, suspended, suspendedAt.plusSeconds(300)).step());
        assertEquals(RESUME, decide(CONFIG, wait, suspended, cooldown).step());
    }
    @Test void operationOwnershipMustMatchWhenKnown() {
        var wait = new Tracking(WAIT_RESUME, DUE, START, null, DUE, null, "op1");
        var other = new Live("suspended", "suspended", START, null, false, true, "other");
        assertEquals(Step.REVIEW, decide(CONFIG, wait, other, DUE.plusSeconds(600)).step());
    }
    @Test void interruptedIntentsAndTimeoutDoNotRepeatMutation() {
        var intent = new Tracking(SUSPEND_INTENT, DUE, START, null, null, null, null);
        assertEquals(Step.REVIEW, decide(CONFIG, intent, live("running", START, null), DUE).step());
        var verify = new Tracking(VERIFY_RESUME, DUE, START, null, DUE, null, null);
        assertEquals(Step.REVIEW, decide(CONFIG, verify, live("suspended", START, null), DUE.plusSeconds(300)).step());
    }
    @Test void resumeRequiresRuntimeConfirmationAndPreservesVault() {
        var wait = new Tracking(WAIT_RESUME, DUE, START, null, DUE, null, null);
        var unknownVault = new Live("suspended", "suspended", START, null, false, null, null);
        assertEquals(Step.REVIEW, decide(CONFIG, wait, unknownVault, DUE.plusSeconds(300)).step());
        var verify = new Tracking(VERIFY_RESUME, DUE, START, null, DUE, "op2", null);
        assertEquals(WAIT, decide(CONFIG, verify, new Live("running", "running", DUE, null, false, true, "op2"), DUE.plusSeconds(15)).step());
        assertEquals(CONFIRM_RESUME, decide(CONFIG, verify, new Live("running", "running", DUE, null, true, true, "op2"), DUE.plusSeconds(15)).step());
    }
    @Test void conflictingDesiredStateAndExcessiveDurationAreRejected() {
        assertEquals(WAIT, decide(CONFIG, idle(null), new Live("running", "stopped", START, null, true, true, null), DUE).step());
        assertThrows(IllegalArgumentException.class, () -> new Config(0, 5));
        assertThrows(IllegalArgumentException.class, () -> Config.from(Map.of("runMinutes", 2.5)));
        assertThrows(IllegalArgumentException.class, () -> new Config(470, 604801));
        assertEquals(CONFIG, Config.from(Map.of()));
    }

    @Test void legacyMinutesConvertToSecondsAndNamePersists() {
        assertEquals(CONFIG, Config.from(Map.of("runMinutes", 470, "resumeDelayMinutes", 5)));
        var one = new Config(470, 1, "Nightly VM lifecycle");
        assertEquals(one, Config.from(one.map()));
        assertEquals(60, Config.from(Map.of("resumeDelayMinutes", 1)).resumeDelaySeconds());
        assertThrows(IllegalArgumentException.class, () -> new Config(470, 0));
        assertThrows(IllegalArgumentException.class, () -> new Config(470, 1, "  "));
        assertThrows(IllegalArgumentException.class, () -> Config.from(Map.of("resumeDelaySeconds", 1.5)));
    }
    @Test void oneSecondDelayStartsOnlyAfterConfirmedSuspension() {
        var one = new Config(470, 1);
        var verify = new Tracking(VERIFY_SUSPEND, DUE, START, null, null, "op1", null);
        var suspended = new Live("suspended", "suspended", START, null, false, true, "op1");
        var confirmation = decide(one, verify, suspended, DUE);
        assertEquals(CONFIRM_SUSPEND, confirmation.step());
        assertEquals(DUE.plusSeconds(1), confirmation.resumeAt());
        var paused = new Tracking(WAIT_RESUME, DUE, START, null, DUE, null, "op1");
        assertEquals(WAIT, decide(one, paused, suspended, DUE.plusMillis(999)).step());
        assertEquals(RESUME, decide(one, paused, suspended, DUE.plusSeconds(1)).step());
        var cooling = new Live("suspended", "suspended", START, DUE.plusSeconds(20), false, true, "op1");
        assertEquals(WAIT, decide(one, paused, cooling, DUE.plusSeconds(1)).step());
        assertEquals(DUE.plusSeconds(20), decide(one, paused, cooling, DUE.plusSeconds(1)).resumeAt());
        assertEquals(1, firstSuspendVerificationSeconds(one));
        assertEquals(1, suspendVerificationSeconds(one, DUE, DUE.plusSeconds(2)));
        assertEquals(3, suspendVerificationSeconds(one, DUE, DUE.plusSeconds(6)));
        assertEquals(15, suspendVerificationSeconds(one, DUE, DUE.plusSeconds(35)));
        assertEquals(15, firstSuspendVerificationSeconds(CONFIG));
    }
}
