package com.kamalkavin96.backend.tools.apps.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ToolAppDtos {
    private ToolAppDtos() {}
    public record Input(String name,String url,String description,String providerId,String hostingAccount,
        String hostingResource,String region,String environment,String category,List<String> tags,Boolean pinned,
        String docsUrl,String repositoryUrl,String monitoringUrl,String healthUrl,Boolean monitorEnabled,
        Integer checkIntervalSeconds,Long revision,String logoAction,String logoPngBase64) {}
    public record Pin(Boolean pinned,Long revision) {}
    public record App(UUID id,String name,String url,String description,String providerId,String hostingAccount,
        String hostingResource,String region,String environment,String category,List<String> tags,boolean pinned,
        String docsUrl,String repositoryUrl,String monitoringUrl,String healthUrl,boolean monitorEnabled,
        int checkIntervalSeconds,String status,boolean probeRunning,boolean stale,boolean probeAllowed,
        String lastStatus,Integer lastHttpStatus,Long lastLatencyMs,String lastCheckMessage,Instant lastCheckedAt,
        Instant nextCheckAt,long revision,Instant createdAt,Instant updatedAt,UUID logoVersion) {}
    public record Page<T>(List<T> content,long totalElements,int page,int size,int totalPages) {}
    public record Summary(long total,long pinned,long monitored,long up,long down,long degraded,long pending,long blocked,long disabled) {}
    public record Filters(List<AppFilterOption> tags,List<AppFilterOption> categories,
        List<AppFilterOption> providers,List<AppFilterOption> environments,List<AppFilterOption> regions,
        List<AppFilterOption> accounts,List<AppFilterOption> resources,long withDescription,long withLogo) {}
    public record Check(UUID id,Instant checkedAt,String status,Integer httpStatus,long latencyMs,String message) {}
    public record History(Page<Check> checks,Instant since,long samples,long up,long down,long degraded,
        Double checkSuccessPct,Double averageLatencyMs,Long maxLatencyMs) {}
    public record Accepted(String message) {}
}
