package com.kamalkavin96.backend.application.jobmanager.service;

import com.kamalkavin96.backend.application.jobmanager.dto.JobManagerDtos.JobSummary;
import com.kamalkavin96.backend.jobs.service.ProviderJobDefinition;
import com.kamalkavin96.backend.jobs.service.ProviderJobStore;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class JobManagerCatalogService {
    private final ProviderJobStore jobs;
    private final Map<String, ProviderJobDefinition> definitions;

    public JobManagerCatalogService(ProviderJobStore jobs, List<ProviderJobDefinition> definitions) {
        this.jobs = jobs;
        this.definitions = definitions.stream()
                .collect(Collectors.toUnmodifiableMap(ProviderJobDefinition::id, Function.identity()));
    }

    /** Pure catalog read. Does not reconcile provider inventory or execute any job. */
    public List<JobSummary> list() {
        return jobs.listAll().stream().map(this::summary).toList();
    }

    private JobSummary summary(ProviderJobStore.Snapshot job) {
        var processor = definitions.get(job.id());
        var definition = processor == null ? null : processor.definition();
        String name = definition == null ? job.jobKey() : definition.name();
        // Only a declared public display-name field may affect the catalog label.
        // Never send the stored configuration map to a generic frontend.
        if (definition != null && definition.fields().stream().anyMatch(field ->
                "displayName".equals(field.key()) && field.type() == ProviderJobDefinition.FieldType.TEXT)) {
            Object displayName = job.config().get("displayName");
            if (displayName instanceof String label && !label.isBlank()) name = label;
        }
        return new JobSummary(job.id(), job.provider(), job.jobKey(), name,
                definition == null ? "Job definition is not registered in this backend." : definition.description(),
                definition != null, definition == null ? null : definition.targetPanel(),
                job.enabled(), job.status(), job.nextRunAt(), job.lastStartedAt(),
                job.lastFinishedAt(), job.heartbeatAt(), job.runCount(),
                job.lastProcessedCount(), job.updatedAt());
    }
}
