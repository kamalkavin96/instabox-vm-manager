package com.kamalkavin96.backend.oracle.billing;

import com.kamalkavin96.backend.oracle.workspace.OracleWorkspaceAccess;
import com.oracle.bmc.model.BmcException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/oracle/billing/{tenancyId}")
public class OracleBillingController {
    private final OracleBillingService billing;
    private final OracleWorkspaceAccess access;

    @ExceptionHandler(BmcException.class)
    public ResponseEntity<Map<String, String>> failure(BmcException ex) {
        int status = ex.getStatusCode();
        return ResponseEntity.status(status >= 400 && status < 500 ? status : 502).body(Map.of("message",
                "OCI billing request failed (" + status
                        + "). Verify subscription, IAM permissions and query parameters.",
                "requestId", ex.getOpcRequestId() == null ? "" : ex.getOpcRequestId()));
    }

    @GetMapping("/usage")
    public OracleBillingService.UsagePage usage(HttpServletRequest req, @PathVariable String tenancyId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate end,
            @RequestParam(defaultValue = "DAILY") String granularity,
            @RequestParam(defaultValue = "service") String dimension,
            @RequestParam(defaultValue = "false") boolean quantities,
            @RequestParam(defaultValue = "false") boolean forecast,
            @RequestParam(required = false) String page) {
        access.require(req);
        return billing.usage(tenancyId, start, end, granularity, dimension, quantities, forecast, page);
    }

    @GetMapping("/budgets")
    public Object budgets(HttpServletRequest req, @PathVariable String tenancyId,
            @RequestParam(required = false) String page) {
        access.require(req);
        return billing.budgets(tenancyId, page);
    }

    @PostMapping("/budgets")
    public Object create(HttpServletRequest req, @PathVariable String tenancyId,
            @RequestBody OracleBillingService.BudgetInput input) {
        access.require(req);
        return billing.createBudget(tenancyId, input);
    }

    @PutMapping("/budgets/{id}")
    public Object update(HttpServletRequest req, @PathVariable String tenancyId, @PathVariable String id,
            @RequestBody OracleBillingService.BudgetInput input) {
        access.require(req);
        return billing.updateBudget(tenancyId, id, input);
    }

    @DeleteMapping("/budgets/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(HttpServletRequest req, @PathVariable String tenancyId, @PathVariable String id) {
        access.require(req);
        billing.deleteBudget(tenancyId, id);
    }

    @GetMapping("/budgets/{id}/alerts")
    public Object alerts(HttpServletRequest req, @PathVariable String tenancyId, @PathVariable String id,
            @RequestParam(required = false) String page) {
        access.require(req);
        return billing.alerts(tenancyId, id, page);
    }

    @PostMapping("/budgets/{id}/alerts")
    public Object createAlert(HttpServletRequest req, @PathVariable String tenancyId, @PathVariable String id,
            @RequestBody OracleBillingService.AlertInput input) {
        access.require(req);
        return billing.createAlert(tenancyId, id, input);
    }

    @PutMapping("/budgets/{id}/alerts/{alert}")
    public Object updateAlert(HttpServletRequest req, @PathVariable String tenancyId, @PathVariable String id,
            @PathVariable String alert, @RequestBody OracleBillingService.AlertInput input) {
        access.require(req);
        return billing.updateAlert(tenancyId, id, alert, input);
    }

    @DeleteMapping("/budgets/{id}/alerts/{alert}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAlert(HttpServletRequest req, @PathVariable String tenancyId, @PathVariable String id,
            @PathVariable String alert) {
        access.require(req);
        billing.deleteAlert(tenancyId, id, alert);
    }

    @GetMapping("/subscriptions")
    public Object subscriptions(HttpServletRequest req, @PathVariable String tenancyId,
            @RequestParam(required = false) String page) {
        access.require(req);
        return billing.subscriptions(tenancyId, page);
    }

    @GetMapping("/limits/services")
    public Object services(HttpServletRequest req, @PathVariable String tenancyId,
            @RequestParam(required = false) String region, @RequestParam(required = false) String page) {
        access.require(req);
        return billing.services(tenancyId, region, page);
    }

    @GetMapping("/limits")
    public Object limits(HttpServletRequest req, @PathVariable String tenancyId,
            @RequestParam(required = false) String region, @RequestParam String service,
            @RequestParam(required = false) String page) {
        access.require(req);
        return billing.limits(tenancyId, region, service, page);
    }

    @GetMapping("/limits/availability")
    public Object availability(HttpServletRequest req, @PathVariable String tenancyId,
            @RequestParam(required = false) String region, @RequestParam String service, @RequestParam String limit,
            @RequestParam(required = false) String ad) {
        access.require(req);
        return billing.availability(tenancyId, region, service, limit, ad);
    }

    @GetMapping("/reports")
    public Object reports(HttpServletRequest req, @PathVariable String tenancyId,
            @RequestParam(defaultValue = "false") boolean focus, @RequestParam(required = false) String page) {
        access.require(req);
        return billing.reports(tenancyId, focus, page);
    }

    @GetMapping("/reports/download")
    public void download(HttpServletRequest req, HttpServletResponse response, @PathVariable String tenancyId,
            @RequestParam String name) throws IOException {
        access.require(req);
        response.setContentType(MediaType.APPLICATION_OCTET_STREAM_VALUE);
        response.setHeader(HttpHeaders.CONTENT_DISPOSITION,
                ContentDisposition.attachment()
                        .filename(name.substring(name.lastIndexOf('/') + 1).replaceAll("[\\p{Cntrl}]", "_"),
                                StandardCharsets.UTF_8)
                        .build().toString());
        response.setHeader("X-Content-Type-Options", "nosniff");
        billing.downloadReport(tenancyId, name, response.getOutputStream());
    }
}
