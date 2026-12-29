package com.kamalkavin96.backend.instabox.ports.cleanup;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class PortCleanupReviewTest {
    @Test void receiptRejectsDifferentUrlNumberAndBackendRestart() {
        var review = new PortCleanupReview();
        var port = PortCleanupPolicyTest.port("https://p1.instabox.tech/", "public", 8090);
        var token = review.issue(port);
        assertTrue(review.valid(port, token));
        assertFalse(review.valid(PortCleanupPolicyTest.port("https://p2.instabox.tech/", "public", 8090), token));
        assertFalse(review.valid(PortCleanupPolicyTest.port("https://p1.instabox.tech/", "public", 8091), token));
        assertFalse(review.valid(PortCleanupPolicyTest.port("https://p1.instabox.tech/", "private", 8090), token));
        assertFalse(review.valid(port, "1." + "0".repeat(64)));
        assertFalse(new PortCleanupReview().valid(port, token));
    }
}
