package com.kamalkavin96.schedular.instabox.manager.service;

import com.kamalkavin96.schedular.jobs.service.ProviderJobDefinition;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Instabox job ID and validated configuration, independent of any runtime. */
public class InstaboxCycleDefinition implements ProviderJobDefinition {
    public static final String PROVIDER = "instabox";
    public static final String KEY = "auto-cycle";
    public static final String ID = PROVIDER + ":" + KEY;
    @Override public String provider() { return PROVIDER; }
    @Override public String jobKey() { return KEY; }
    @Override public Map<String, Object> defaults() {
        return new CyclePolicy.Config(CyclePolicy.DEFAULT_RUN_MINUTES, CyclePolicy.DEFAULT_PAUSE_SECONDS).map();
    }

    @Override public Definition definition() {
        return new Definition(CyclePolicy.DEFAULT_NAME, "Suspend running, opted-in VMs and resume after the configured delay.",
                true, "instabox-vm-cycle", List.of(
                new Field("displayName", "Job name", "Display label only; the registered job ID is unchanged.", FieldType.TEXT, 1, CyclePolicy.MAX_NAME_LENGTH),
                new Field("runMinutes", "Suspend after VM run starts", "Uses the provider's actual run start time.", FieldType.DURATION_MINUTES, 1, CyclePolicy.MAX_MINUTES),
                new Field("resumeDelaySeconds", "Resume after suspension", "Measured from confirmed suspension. Provider cooldown takes precedence.", FieldType.DURATION_SECONDS, 1, CyclePolicy.MAX_SECONDS)));
    }

    @Override public Map<String, Object> effectiveConfig(Map<String, Object> stored) {
        return CyclePolicy.Config.from(stored).map();
    }

    @Override public Map<String, Object> validateConfig(Map<String, Object> requested) {
        if (!requested.keySet().equals(Set.of("displayName", "runMinutes", "resumeDelaySeconds")))
            throw new IllegalArgumentException("Job name, run duration and resume delay are required");
        return CyclePolicy.Config.from(requested).map();
    }

}
