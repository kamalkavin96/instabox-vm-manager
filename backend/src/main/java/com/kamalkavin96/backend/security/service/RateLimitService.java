package com.kamalkavin96.backend.security.service;

import com.kamalkavin96.backend.security.config.HardeningProperties;
import java.time.Instant;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class RateLimitService {
    private final JdbcTemplate jdbc;
    private final HardeningProperties properties;
    private final FixedWindowLimiter global=new FixedWindowLimiter(1), peers=new FixedWindowLimiter(10000),
            oauth=new FixedWindowLimiter(5000);
    public RateLimitService(JdbcTemplate jdbc, HardeningProperties properties) {
        this.jdbc=jdbc; this.properties=properties;
    }
    public boolean allowPeer(String address, boolean login) {
        long now=Instant.now().getEpochSecond();
        return global.allow("global",properties.globalPerMinute,now)
                && peers.allow(address,properties.peerPerMinute,now)
                && (!login || oauth.allow(address,properties.oauthPerMinute,now));
    }
    public boolean allowIdentity(String bucket, boolean service) {
        int limit=service ? properties.keyPerMinute : properties.ownerPerMinute;
        long window=Instant.now().getEpochSecond()/60;
        return !jdbc.query("""
                INSERT INTO security.rate_limit_windows AS w(bucket,window_start,hits)
                VALUES (?,?,1) ON CONFLICT(bucket,window_start) DO UPDATE
                SET hits=w.hits+1 WHERE w.hits < ? RETURNING hits
                """, (rs,row)->rs.getInt(1),bucket,window,limit).isEmpty();
    }
    public static long retryAfter() { return 60 - Instant.now().getEpochSecond()%60; }
    @Scheduled(fixedDelay=60000)
    public void cleanup() {
        jdbc.update("DELETE FROM security.rate_limit_windows WHERE window_start < ?",Instant.now().getEpochSecond()/60-2);
    }
}
