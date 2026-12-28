package com.kamalkavin96.backend.jobs.service;

import com.kamalkavin96.backend.instabox.manager.service.InstaboxCycleDefinition;
import java.util.Map;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ProviderJobDefinitionTest {
    @Test void definitionSupportsSecondsAndLegacyPersistedMinutes() {
        var definition=new InstaboxCycleDefinition();
        assertEquals("instabox:auto-cycle",definition.id());
        assertEquals(470,definition.defaults().get("runMinutes"));
        var config=Map.<String,Object>of("displayName","My job","runMinutes",470,"resumeDelaySeconds",1);
        assertEquals(config,definition.validateConfig(config));
        assertEquals(300,definition.effectiveConfig(Map.of("runMinutes",470,"resumeDelayMinutes",5)).get("resumeDelaySeconds"));
        assertThrows(IllegalArgumentException.class,() -> definition.validateConfig(Map.of("runMinutes",470,"resumeDelaySeconds",0,"displayName","My job")));
    }
}
