package com.kamalkavin96.backend.instabox.services.bulk;
import org.junit.jupiter.api.Test;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import static com.kamalkavin96.backend.instabox.services.bulk.InstaboxBulkAction.*;
import static org.junit.jupiter.api.Assertions.*;

class InstaboxBulkPolicyTest {
    private final Instant now = Instant.parse("2026-01-01T00:00:00Z");
    @Test void onlyValidSourceStatesAreAccepted() {
        assertNull(InstaboxBulkPolicy.skipReason(START,"stopped","stopped",null,now));
        assertNull(InstaboxBulkPolicy.skipReason(STOP,"ready","running",null,now));
        assertNull(InstaboxBulkPolicy.skipReason(SUSPEND,"active",null,null,now));
        assertNull(InstaboxBulkPolicy.skipReason(RESUME,"paused","suspended",null,now));
        assertNotNull(InstaboxBulkPolicy.skipReason(START,"running",null,null,now));
        assertNotNull(InstaboxBulkPolicy.skipReason(STOP,"stopped",null,null,now));
        assertNotNull(InstaboxBulkPolicy.skipReason(RESUME,"stopping",null,null,now));
        assertNotNull(InstaboxBulkPolicy.skipReason(SUSPEND,null,null,null,now));
    }
    @Test void pendingStateAndCooldownAreSkipped() {
        assertNotNull(InstaboxBulkPolicy.skipReason(START,"stopped","running",null,now));
        assertNotNull(InstaboxBulkPolicy.skipReason(RESUME,"suspended",null,
                OffsetDateTime.ofInstant(now.plusSeconds(300),ZoneOffset.UTC),now));
        assertNull(InstaboxBulkPolicy.skipReason(START,"stopped",null,
                OffsetDateTime.ofInstant(now.minusSeconds(1),ZoneOffset.UTC),now));
    }
    @Test void syncWorksInEveryState() {
        assertNull(InstaboxBulkPolicy.skipReason(SYNC,"starting","running",null,now));
        assertNull(InstaboxBulkPolicy.skipReason(SYNC,"stopped",null,null,now));
        assertNull(InstaboxBulkPolicy.skipReason(SYNC,null,null,null,now));
    }
}
