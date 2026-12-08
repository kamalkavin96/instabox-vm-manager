package com.kamalkavin96.backend.jobengine.dto.request;

import java.time.Instant;

import org.springframework.format.annotation.DateTimeFormat;

import com.kamalkavin96.backend.jobengine.enums.JobPriority;
import com.kamalkavin96.backend.jobengine.enums.JobStatus;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class JobFilterRequest {

    private String jobId;
    private String jobType;
    private String provider;
    private JobStatus status;
    private JobPriority priority;

    private String accountId;
    private String resourceId;
    private String processorId;
    private String createdBy;

    private String search;

    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private Instant createdFrom;

    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
    private Instant createdTo;

    @Min(0)
    private int page = 0;

    @Min(1)
    @Max(100)
    private int size = 20;

    private String sortBy = "createdAt";

    private String sortDirection = "DESC";
}