package com.kamalkavin96.backend.aiven.service;

import com.kamalkavin96.backend.aiven.client.AivenLiveMetricsApiClient;
import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.dto.response.AivenLiveMetricsResponse;
import com.kamalkavin96.backend.aiven.exception.AivenException;
import com.kamalkavin96.backend.aiven.repository.AivenServiceRepository;
import com.kamalkavin96.backend.aiven.util.AivenMetricTableParser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AivenLiveMetricsService {
    private final AivenServiceRepository repository;
    private final AivenOrganizationAccountResolver accountResolver;
    private final AivenAccountTokenService tokenService;
    private final AivenLiveMetricsApiClient api;
    private static final Set<String> PERIODS = Set.of("hour", "day", "week", "month", "year");

    public AivenLiveMetricsResponse read(UUID id, String requestedPeriod) {
        String period = requestedPeriod == null ? "hour" : requestedPeriod.toLowerCase(Locale.ROOT);
        if (!PERIODS.contains(period)) throw new AivenException(AivenErrorCode.INVALID_REQUEST);
        var resource = repository.findById(id)
                .orElseThrow(() -> new AivenException(AivenErrorCode.SERVICE_NOT_FOUND));
        if ("application".equalsIgnoreCase(resource.getServiceType()))
            throw new AivenException(AivenErrorCode.INVALID_REQUEST);
        String org = resource.getOrganizationId();
        String account = accountResolver.resolveAccount(org);
        String token = tokenService.getTokenForOrganization(account, org);
        var result = api.fetch(token, resource.getProjectId(), resource.getServiceName(), period);
        return AivenMetricTableParser.parse(period, result, Instant.now());
    }
}
