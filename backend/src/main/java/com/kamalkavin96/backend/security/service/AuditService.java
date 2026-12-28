package com.kamalkavin96.backend.security.service;

import com.kamalkavin96.backend.security.config.HardeningProperties;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.HandlerMapping;

@Service
public class AuditService {
    private static final Logger LOG=LoggerFactory.getLogger(AuditService.class);
    public static final String EVENT="im.audit.event", SUBJECT="im.audit.subject", TARGET="im.audit.target";
    private final JdbcTemplate jdbc;
    private final FixedWindowLimiter rejectionSamples=new FixedWindowLimiter(1);
    private final HardeningProperties properties;
    public AuditService(JdbcTemplate jdbc,HardeningProperties properties) { this.jdbc=jdbc;this.properties=properties; }

    public record Entry(UUID id,Instant occurredAt,String actorType,String actorSubject,UUID keyId,UUID targetId,
                        String eventType,String httpMethod,String route,String peerAddress,Integer status,String outcome,Long durationMs) {}
    public record Page(List<Entry> items,int page,boolean hasMore) {}
    public static String peer(HttpServletRequest request) {
        String address=request.getRemoteAddr();
        return address!=null && address.length()<=64 && address.matches("[0-9a-fA-F:.%]+") ? address : "unknown";
    }
    public static String safeRoute(HttpServletRequest req) {
        String path=req.getRequestURI().substring(req.getContextPath().length());
        if (path.equals("/oauth2/authorization/google") || path.equals("/login/oauth2/code/google")
                || path.equals("/api/v1/auth/logout") || path.equals("/api/v1/auth/session")) return path;
        if (path.equals("/swagger-ui.html") || path.equals("/swagger-ui") || path.startsWith("/swagger-ui/")
                || path.startsWith("/webjars/swagger-ui/")) return "/swagger-ui/**";
        if (path.equals("/v3/api-docs") || path.equals("/v3/api-docs.yaml") || path.startsWith("/v3/api-docs/"))
            return "/v3/api-docs/**";
        for (String module:List.of("auth","instabox","machines","ssh","oracle","cloudflare","huggingface","aws","gcp",
                "aiven","mongodb","render","vercel","azure","amplify","koyeb","tailscale","tools")) {
            String prefix="/api/v1/"+module;
            if (path.equals(prefix) || path.startsWith(prefix+"/")) return prefix+"/**";
        }
        return "/unmatched";
    }
    public void rejected(HttpServletRequest req,String event,int status) {
        if (!rejectionSamples.allow("rejected",60,Instant.now().getEpochSecond())) return;
        try {
            UUID id=start(req,"ANONYMOUS",null,null,event,safeRoute(req));
            finish(id,req,status,"DENIED",0);
        } catch (RuntimeException ignored) { /* best effort for anonymous traffic */ }
    }
    public UUID start(HttpServletRequest request,String type,String subject,UUID key,String event,String route) {
        UUID id=UUID.randomUUID();
        jdbc.update("""
                INSERT INTO security.audit_events(id,actor_type,actor_subject,key_id,event_type,http_method,route,peer_address,outcome)
                VALUES (?,?,?,?,?,?,?,?,'STARTED')
                """,id,type,subject,key,event,request.getMethod().matches("[A-Z]{1,12}")?request.getMethod():"OTHER",route,peer(request));
        return id;
    }
    public void finish(UUID id,HttpServletRequest req,int status,String outcome,long duration) {
        Object pattern=req.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
        String route=pattern==null?null:pattern.toString();
        if (route!=null && (route.length()>255 || !route.startsWith("/"))) route=null;
        String event=req.getAttribute(EVENT) instanceof String s?s:null;
        String subject=req.getAttribute(SUBJECT) instanceof String s?s:null;
        UUID target=req.getAttribute(TARGET) instanceof UUID u?u:null;
        try {
            jdbc.update("""
                    UPDATE security.audit_events SET route=COALESCE(?,route), event_type=COALESCE(?,event_type),
                        actor_subject=COALESCE(?,actor_subject), actor_type=CASE WHEN CAST(? AS varchar) IS NOT NULL THEN 'OWNER' ELSE actor_type END,
                        target_id=?,status=?,outcome=?,duration_ms=? WHERE id=?
                    """,route,event,subject,subject,target,status,outcome,duration,id);
        } catch (RuntimeException ignored) {
            LOG.error("Audit finalization failed for event {}",id);
        }
    }
    public Page list(int page,int size) {
        int safePage=Math.max(0,Math.min(page,200)),safeSize=Math.max(1,Math.min(size,100));
        var rows=jdbc.query("""
                SELECT * FROM security.audit_events ORDER BY occurred_at DESC,id DESC LIMIT ? OFFSET ?
                """,(rs,row)->new Entry(rs.getObject("id",UUID.class),rs.getTimestamp("occurred_at").toInstant(),
                rs.getString("actor_type"),rs.getString("actor_subject"),rs.getObject("key_id",UUID.class),
                rs.getObject("target_id",UUID.class),rs.getString("event_type"),rs.getString("http_method"),
                rs.getString("route"),rs.getString("peer_address"),rs.getObject("status",Integer.class),
                rs.getString("outcome"),rs.getObject("duration_ms",Long.class)),safeSize+1,safePage*safeSize);
        return new Page(rows.subList(0,Math.min(rows.size(),safeSize)),safePage,rows.size()>safeSize && safePage<200);
    }
    @Scheduled(fixedDelay=60000)
    public void cleanup() {
        jdbc.update("""
                DELETE FROM security.audit_events WHERE id IN
                  (SELECT id FROM security.audit_events WHERE occurred_at < now() - (? * interval '1 day')
                   ORDER BY occurred_at LIMIT 5000)
                """,properties.auditDays);
    }
}
