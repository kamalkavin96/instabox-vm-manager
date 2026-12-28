package com.kamalkavin96.backend.instabox.manager.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Control-plane-only definition and target rescheduling hook. */
@Component @RequiredArgsConstructor
public class InstaboxCycleJobConfig extends InstaboxCycleDefinition {
    private final InstaboxVmCycleStore store;
    @Override public void configurationChanged(boolean enabled) {
        if (enabled) store.rescheduleEnabled();
    }
}
