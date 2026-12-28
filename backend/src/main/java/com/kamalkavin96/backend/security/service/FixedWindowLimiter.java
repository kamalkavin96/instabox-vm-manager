package com.kamalkavin96.backend.security.service;

import java.util.HashMap;
import java.util.Map;

/** Bounded per-process pre-auth limiter. An overflow bucket prevents memory abuse. */
public final class FixedWindowLimiter {
    private final int maximumBuckets;
    private final Map<String,Integer> counts = new HashMap<>();
    private long window = Long.MIN_VALUE;
    private int overflow;
    public FixedWindowLimiter(int maximumBuckets) {
        if (maximumBuckets < 1) throw new IllegalArgumentException();
        this.maximumBuckets = maximumBuckets;
    }
    public synchronized boolean allow(String bucket, int limit, long epochSecond) {
        long current = Math.floorDiv(epochSecond,60);
        if (current != window) { counts.clear(); overflow=0; window=current; }
        if (!counts.containsKey(bucket) && counts.size() >= maximumBuckets) {
            if (overflow >= limit) return false;
            overflow++;
            return true;
        }
        int hits=counts.getOrDefault(bucket,0);
        if (hits >= limit) return false;
        counts.put(bucket,hits+1);
        return true;
    }
}
