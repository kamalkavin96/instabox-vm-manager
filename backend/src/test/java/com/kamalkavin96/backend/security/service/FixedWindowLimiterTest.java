package com.kamalkavin96.backend.security.service;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class FixedWindowLimiterTest {
    @Test void limitResetsAndOverflowIsBounded() {
        var limiter=new FixedWindowLimiter(1);
        assertTrue(limiter.allow("a",2,59));
        assertTrue(limiter.allow("a",2,59));
        assertFalse(limiter.allow("a",2,59));
        assertTrue(limiter.allow("b",2,59));
        assertTrue(limiter.allow("c",2,59));
        assertFalse(limiter.allow("d",2,59));
        assertTrue(limiter.allow("a",2,60));
    }
}
