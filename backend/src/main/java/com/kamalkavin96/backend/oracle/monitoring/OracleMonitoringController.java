package com.kamalkavin96.backend.oracle.monitoring;

import com.kamalkavin96.backend.oracle.config.OracleClientFactory;
import com.kamalkavin96.backend.oracle.services.OracleCredentialService;
import com.kamalkavin96.backend.oracle.workspace.OracleSshService;
import com.kamalkavin96.backend.oracle.workspace.OracleWorkspaceAccess;
import com.oracle.bmc.monitoring.MonitoringClient;
import com.oracle.bmc.monitoring.model.SummarizeMetricsDataDetails;
import com.oracle.bmc.monitoring.requests.SummarizeMetricsDataRequest;
import com.oracle.bmc.model.BmcException;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
import org.springframework.web.server.ResponseStatusException;
import java.time.*;
import java.util.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/oracle/monitoring/{tenancyId}/instances/{id}")
public class OracleMonitoringController {
    private final OracleClientFactory clients;
    private final OracleCredentialService credentials;
    private final OracleSshService ssh;
    private final OracleWorkspaceAccess access;
    private static final Map<String, String> METRICS = Map.of(
            "CpuUtilization", "%", "MemoryUtilization", "%", "LoadAverage", "load",
            "DiskBytesRead", "bytes", "DiskBytesWritten", "bytes", "NetworksBytesIn", "bytes", "NetworksBytesOut",
            "bytes");

    public record Point(String time, Double value) {
    }

    public record Series(Map<String, String> dimensions, List<Point> points) {
    }

    public record Metric(String name, String unit, List<Series> series, String fetchedAt) {
    }

    @ExceptionHandler(BmcException.class)
    public ResponseEntity<Map<String, String>> failed(BmcException e) {
        int status = e.getStatusCode();
        return ResponseEntity.status(status >= 400 && status < 500 ? status : 502).body(Map.of("message",
                "OCI monitoring unavailable (" + status + "); verify metrics permissions and compute agent"));
    }

    @GetMapping
    public Metric metric(HttpServletRequest req, @PathVariable String tenancyId, @PathVariable String id,
            @RequestParam(defaultValue = "CpuUtilization") String metric, @RequestParam(defaultValue = "6") int hours) {
        access.require(req);
        if (!METRICS.containsKey(metric) || !Set.of(1, 6, 24, 168).contains(hours)
                || !id.matches("ocid1\\.instance\\.[a-zA-Z0-9._-]+"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid metric, resource or interval");
        var instance = ssh.instance(tenancyId, id);
        var end = Instant.now();
        var start = end.minus(Duration.ofHours(hours));
        String window = hours <= 6 ? "5m" : hours <= 24 ? "15m" : "1h";
        // Byte counters are aggregated as sum per window; utilization/load are
        // averages.
        String statistic = METRICS.get(metric).equals("bytes") ? "sum" : "mean";
        String mql = metric + "[" + window + "]{resourceId=\"" + id + "\"}." + statistic + "()";
        try (var api = MonitoringClient.builder().configuration(clients.createClientConfiguration())
                .build(credentials.getAuthenticationProvider(tenancyId))) {
            api.setRegion(instance.getRegion());
            var response = api.summarizeMetricsData(
                    SummarizeMetricsDataRequest.builder().compartmentId(instance.getCompartmentId())
                            .summarizeMetricsDataDetails(SummarizeMetricsDataDetails.builder()
                                    .namespace("oci_computeagent").query(mql)
                                    .startTime(Date.from(start)).endTime(Date.from(end)).resolution(window).build())
                            .build());
            return new Metric(metric, METRICS.get(metric), response.getItems().stream().map(s -> new Series(
                    s.getDimensions(),
                    s.getAggregatedDatapoints().stream()
                            .map(p -> new Point(p.getTimestamp().toInstant().toString(), p.getValue())).toList()))
                    .toList(), Instant.now().toString());
        }
    }
}
