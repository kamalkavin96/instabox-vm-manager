package com.kamalkavin96.backend.oracle.billing;

import com.kamalkavin96.backend.oracle.config.OracleClientFactory;
import com.kamalkavin96.backend.oracle.repository.OracleTenancyRepository;
import com.kamalkavin96.backend.oracle.services.OracleCredentialService;
import com.oracle.bmc.usageapi.UsageapiClient;
import com.oracle.bmc.usageapi.model.*;
import com.oracle.bmc.usageapi.requests.RequestSummarizedUsagesRequest;
import com.oracle.bmc.budget.BudgetClient;
import com.oracle.bmc.budget.model.*;
import com.oracle.bmc.budget.requests.*;
import com.oracle.bmc.limits.LimitsClient;
import com.oracle.bmc.limits.requests.*;
import com.oracle.bmc.objectstorage.requests.*;
import com.oracle.bmc.tenantmanagercontrolplane.SubscriptionClient;
import com.oracle.bmc.tenantmanagercontrolplane.requests.ListSubscriptionsRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
@RequiredArgsConstructor
public class OracleBillingService {
    private final OracleClientFactory clients;
    private final OracleCredentialService credentials;
    private final OracleTenancyRepository tenancies;
    private final java.util.concurrent.Semaphore usageSlots = new java.util.concurrent.Semaphore(8,true);

    public record Page<T>(List<T> items, String nextPage) {}
    public record UsageRow(String start, String end, String service, String region, String compartmentId,
                           String resourceId, String sku, String unit, String currency, String subscriptionId,
                           BigDecimal amount, BigDecimal quantity, boolean forecast) {}
    public record UsagePage(List<UsageRow> items, String nextPage, String fetchedAt) {}
    public record BudgetInput(String name, BigDecimal amount) {}
    public record BudgetView(String id,String displayName,BigDecimal amount,BigDecimal actualSpend,BigDecimal forecastedSpend,Integer alertRuleCount,List<String> targets,String resetPeriod,String timeSpendComputed) {}
    public record AlertView(String id,String displayName,String type,BigDecimal threshold,String thresholdType,String recipients) {}
    public record AlertInput(String name, String type, BigDecimal threshold, String recipients) {}
    public record Report(String name, Long size, String modified) {}
    public record LimitAvailability(Number used, Number available, BigDecimal quota) {}

    private static final Set<String> GROUPS = Set.of("service","region","compartmentId","resourceId","skuName","unit","subscriptionId");
    private static final String COST_PREFIX = "reports/cost-csv/";
    private static final String FOCUS_PREFIX = "FOCUS Reports/";

    private String home(String tenancy) {
        var row = tenancies.findByTenancyId(tenancy).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,"Tenancy not found"));
        return row.getHomeRegionName() == null || row.getHomeRegionName().isBlank() ? row.getRegion() : row.getHomeRegionName();
    }
    private static ResponseStatusException invalid(String text) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,text);
    }
    private static String iso(Date date){return date==null?null:date.toInstant().toString();}
    private static Date utc(LocalDate date) { return Date.from(date.atStartOfDay(ZoneOffset.UTC).toInstant()); }

    public UsagePage usage(String tenancy, LocalDate start, LocalDate end, String granularity,
                           String dimension, boolean quantities, boolean forecast, String page) {
        if (start == null || end == null || !end.isAfter(start) || end.isAfter(LocalDate.now(ZoneOffset.UTC).plusDays(1)))
            throw invalid("Choose a valid UTC date interval (exclusive end)");
        boolean monthly = "MONTHLY".equals(granularity);
        if (!monthly && !"DAILY".equals(granularity)) throw invalid("Unsupported granularity");
        if (monthly ? start.getDayOfMonth()!=1 || end.getDayOfMonth()!=1 || end.isAfter(start.plusMonths(12))
                    : ChronoUnit.DAYS.between(start,end)>90)
            throw invalid("Use at most 90 days, or 12 full calendar months");
        if (!"total".equals(dimension) && !GROUPS.contains(dimension)) throw invalid("Unsupported cost dimension");
        if (forecast && (quantities || monthly || !"total".equals(dimension))) throw invalid("Forecast uses daily cost totals");
        var groupBy = new ArrayList<String>();
        if (!"total".equals(dimension)) groupBy.add(dimension);
        if (quantities && !groupBy.contains("unit")) groupBy.add("unit");
        if (quantities && !groupBy.contains("skuName")) groupBy.add("skuName");
        var details = RequestSummarizedUsagesDetails.builder().tenantId(tenancy)
                .timeUsageStarted(utc(start)).timeUsageEnded(utc(end))
                .granularity(monthly ? RequestSummarizedUsagesDetails.Granularity.Monthly : RequestSummarizedUsagesDetails.Granularity.Daily)
                .queryType(quantities ? RequestSummarizedUsagesDetails.QueryType.UsageOnly : RequestSummarizedUsagesDetails.QueryType.Cost)
                .isAggregateByTime(false).groupBy(groupBy);
        if ("compartmentId".equals(dimension)) details.compartmentDepth(BigDecimal.valueOf(6));
        if (forecast) {
            var monthEnd = LocalDate.now(ZoneOffset.UTC).plusMonths(1).withDayOfMonth(1);
            if (!end.isBefore(monthEnd)) throw invalid("Forecast interval must end before month end");
            details.forecast(Forecast.builder().forecastType(Forecast.ForecastType.Basic)
                    .timeForecastStarted(utc(end)).timeForecastEnded(utc(monthEnd)).build());
        }
        if(!usageSlots.tryAcquire())throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Billing query capacity reached; retry shortly");
        try (var api = UsageapiClient.builder().configuration(clients.createClientConfiguration()).build(credentials.getAuthenticationProvider(tenancy))) {
            api.setRegion(home(tenancy));
            var response = api.requestSummarizedUsages(RequestSummarizedUsagesRequest.builder()
                    .requestSummarizedUsagesDetails(details.build()).limit(1000).page(page).build());
            return new UsagePage(response.getUsageAggregation().getItems().stream().map(r -> new UsageRow(
                    iso(r.getTimeUsageStarted()),iso(r.getTimeUsageEnded()),r.getService(),r.getRegion(),r.getCompartmentId(),
                    r.getResourceId(),r.getSkuName(),r.getUnit(),r.getCurrency(),r.getSubscriptionId(),r.getComputedAmount(),
                    r.getComputedQuantity(),Boolean.TRUE.equals(r.getIsForecast()))).toList(),response.getOpcNextPage(),Instant.now().toString());
        } finally { usageSlots.release(); }
    }

    private BudgetClient budgetClient(String tenancy) {
        var region = home(tenancy);
        var api = BudgetClient.builder().configuration(clients.createClientConfiguration()).build(credentials.getAuthenticationProvider(tenancy));
        api.setRegion(region);
        return api;
    }
    private void validate(BudgetInput input) {
        if (input == null || input.name()==null || input.name().isBlank() || input.name().length()>100 ||
                input.amount()==null || input.amount().signum()<=0 || input.amount().compareTo(new BigDecimal("999999999999"))>0 ||
                input.amount().stripTrailingZeros().scale()>0) throw invalid("Budget name and positive whole amount required");
    }
    private com.oracle.bmc.budget.responses.GetBudgetResponse owned(BudgetClient api,String tenancy,String id) {
        var result = api.getBudget(GetBudgetRequest.builder().budgetId(id).build());
        if (!tenancy.equals(result.getBudget().getCompartmentId())) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Budget not in tenancy");
        return result;
    }
    public Page<BudgetView> budgets(String tenancy,String page) {
        try(var api=budgetClient(tenancy)) {
            var result=api.listBudgets(ListBudgetsRequest.builder().compartmentId(tenancy).targetType(ListBudgetsRequest.TargetType.All).limit(100).page(page).build());
            return new Page<>(result.getItems().stream().map(b->new BudgetView(b.getId(),b.getDisplayName(),b.getAmount(),b.getActualSpend(),b.getForecastedSpend(),b.getAlertRuleCount(),b.getTargets(),b.getResetPeriod()==null?null:b.getResetPeriod().getValue(),iso(b.getTimeSpendComputed()))).toList(),result.getOpcNextPage());
        }
    }
    public Budget createBudget(String tenancy,BudgetInput input) {
        validate(input);
        try(var api=budgetClient(tenancy)) {
            return api.createBudget(CreateBudgetRequest.builder().createBudgetDetails(CreateBudgetDetails.builder()
                    .compartmentId(tenancy).displayName(input.name()).amount(input.amount())
                    .targetType(TargetType.Compartment).targets(List.of(tenancy)).resetPeriod(ResetPeriod.Monthly).build()).build()).getBudget();
        }
    }
    public Budget updateBudget(String tenancy,String id,BudgetInput input) {
        validate(input);
        try(var api=budgetClient(tenancy)) {
            var previous=owned(api,tenancy,id);
            return api.updateBudget(UpdateBudgetRequest.builder().budgetId(id).ifMatch(previous.getEtag())
                    .updateBudgetDetails(UpdateBudgetDetails.builder().displayName(input.name()).amount(input.amount()).build()).build()).getBudget();
        }
    }
    public void deleteBudget(String tenancy,String id) {
        try(var api=budgetClient(tenancy)) {
            var previous=owned(api,tenancy,id);
            api.deleteBudget(DeleteBudgetRequest.builder().budgetId(id).ifMatch(previous.getEtag()).build());
        }
    }
    public Page<AlertView> alerts(String tenancy,String id,String page) {
        try(var api=budgetClient(tenancy)) {
            owned(api,tenancy,id);
            var result=api.listAlertRules(ListAlertRulesRequest.builder().budgetId(id).limit(100).page(page).build());
            return new Page<>(result.getItems().stream().map(a->new AlertView(a.getId(),a.getDisplayName(),a.getType()==null?null:a.getType().getValue(),a.getThreshold(),a.getThresholdType()==null?null:a.getThresholdType().getValue(),a.getRecipients())).toList(),result.getOpcNextPage());
        }
    }
    private void validate(AlertInput input) {
        if (input==null || input.name()==null || input.name().isBlank() || input.name().length()>100 ||
                input.type()==null || !Set.of("ACTUAL","FORECAST").contains(input.type()) || input.threshold()==null ||
                input.threshold().signum()<=0 || input.threshold().compareTo(BigDecimal.valueOf(10000))>0 ||
                input.threshold().stripTrailingZeros().scale()>2 || input.recipients()==null ||
                input.recipients().length()>1000 || !Arrays.stream(input.recipients().split(",",-1)).allMatch(x->x.trim().matches("[^\\s@,;]+@[^\\s@,;]+\\.[^\\s@,;]+")))
            throw invalid("Provide a name, valid percentage and comma-separated email addresses");
    }
    private AlertType alertType(AlertInput input) { return "ACTUAL".equals(input.type())?AlertType.Actual:AlertType.Forecast; }
    public AlertRule createAlert(String tenancy,String id,AlertInput input) {
        validate(input);
        try(var api=budgetClient(tenancy)) {
            owned(api,tenancy,id);
            return api.createAlertRule(CreateAlertRuleRequest.builder().budgetId(id).createAlertRuleDetails(CreateAlertRuleDetails.builder()
                    .displayName(input.name()).type(alertType(input)).threshold(input.threshold()).thresholdType(ThresholdType.Percentage)
                    .recipients(input.recipients()).build()).build()).getAlertRule();
        }
    }
    public AlertRule updateAlert(String tenancy,String id,String alert,AlertInput input) {
        validate(input);
        try(var api=budgetClient(tenancy)) {
            owned(api,tenancy,id);
            var previous=api.getAlertRule(GetAlertRuleRequest.builder().budgetId(id).alertRuleId(alert).build());
            return api.updateAlertRule(UpdateAlertRuleRequest.builder().budgetId(id).alertRuleId(alert).ifMatch(previous.getEtag())
                    .updateAlertRuleDetails(UpdateAlertRuleDetails.builder().displayName(input.name()).type(alertType(input))
                    .threshold(input.threshold()).thresholdType(ThresholdType.Percentage).recipients(input.recipients()).build()).build()).getAlertRule();
        }
    }
    public void deleteAlert(String tenancy,String id,String alert) {
        try(var api=budgetClient(tenancy)) {
            owned(api,tenancy,id);
            var previous=api.getAlertRule(GetAlertRuleRequest.builder().budgetId(id).alertRuleId(alert).build());
            api.deleteAlertRule(DeleteAlertRuleRequest.builder().budgetId(id).alertRuleId(alert).ifMatch(previous.getEtag()).build());
        }
    }
    public Page<?> subscriptions(String tenancy,String page) {
        try(var api=SubscriptionClient.builder().configuration(clients.createClientConfiguration()).build(credentials.getAuthenticationProvider(tenancy))) {
            api.setRegion(home(tenancy));
            var result=api.listSubscriptions(ListSubscriptionsRequest.builder().compartmentId(tenancy).limit(100).page(page).build());
            return new Page<>(result.getSubscriptionCollection().getItems(),result.getOpcNextPage());
        }
    }
    private LimitsClient limitClient(String tenancy,String region) {
        var resolved=region==null||region.isBlank()?home(tenancy):region;
        if (!resolved.matches("[a-z0-9-]{2,60}")) throw invalid("Invalid region");
        try { com.oracle.bmc.Region.fromRegionId(resolved); } catch(IllegalArgumentException e){ throw invalid("Region is not supported by the installed OCI SDK"); }
        var api=LimitsClient.builder().configuration(clients.createClientConfiguration()).build(credentials.getAuthenticationProvider(tenancy));
        api.setRegion(resolved);
        return api;
    }
    public Page<?> services(String tenancy,String region,String page) {
        try(var api=limitClient(tenancy,region)) {
            var response=api.listServices(ListServicesRequest.builder().compartmentId(tenancy).limit(100).page(page).build());
            return new Page<>(response.getItems(),response.getOpcNextPage());
        }
    }
    public Page<?> limits(String tenancy,String region,String service,String page) {
        try(var api=limitClient(tenancy,region)) {
            var response=api.listLimitValues(ListLimitValuesRequest.builder().compartmentId(tenancy).serviceName(service).limit(100).page(page).build());
            return new Page<>(response.getItems(),response.getOpcNextPage());
        }
    }
    public LimitAvailability availability(String tenancy,String region,String service,String limit,String ad) {
        try(var api=limitClient(tenancy,region)) {
            var builder=GetResourceAvailabilityRequest.builder().compartmentId(tenancy).serviceName(service).limitName(limit);
            if(ad!=null&&!ad.isBlank()) builder.availabilityDomain(ad);
            var value=api.getResourceAvailability(builder.build()).getResourceAvailability();
            return new LimitAvailability(value.getFractionalUsage()!=null?value.getFractionalUsage():value.getUsed(),
                    value.getFractionalAvailability()!=null?value.getFractionalAvailability():value.getAvailable(),value.getEffectiveQuotaValue());
        }
    }
    public Page<Report> reports(String tenancy,boolean focus,String start) {
        try(var api=clients.createObjectStorageClient(credentials.getAuthenticationProvider(tenancy),home(tenancy))) {
            var result=api.listObjects(ListObjectsRequest.builder().namespaceName("bling").bucketName(tenancy)
                    .prefix(focus?FOCUS_PREFIX:COST_PREFIX).fields("name,size,timeModified").limit(100).start(start).build()).getListObjects();
            return new Page<>(result.getObjects().stream().map(x->new Report(x.getName(),x.getSize(),iso(x.getTimeModified()))).toList(),result.getNextStartWith());
        }
    }
    public void downloadReport(String tenancy,String name,OutputStream output) throws IOException {
        if(name==null || name.length()>1024 || !(name.startsWith(COST_PREFIX)||name.startsWith(FOCUS_PREFIX)) ||
                name.contains("..") || name.chars().anyMatch(Character::isISOControl)) throw invalid("Invalid report name");
        try(var api=clients.createObjectStorageClient(credentials.getAuthenticationProvider(tenancy),home(tenancy));
            var in=api.getObject(GetObjectRequest.builder().namespaceName("bling").bucketName(tenancy).objectName(name).build()).getInputStream()) {
            in.transferTo(output);
        }
    }
}
