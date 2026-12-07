package com.kamalkavin96.backend.aws.controller.dynamodb;

import com.kamalkavin96.backend.aws.dto.request.dynamodb.*;
import com.kamalkavin96.backend.aws.dto.response.dynamodb.*;

import com.kamalkavin96.backend.aws.services.dynamodb.AwsDynamoDbTableService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/aws/dynamodb")
@Tag(
        name = "AWS DynamoDB",
        description = "AWS DynamoDB table management"
)
public class AwsDynamoDbTableController {

    private final AwsDynamoDbTableService service;

    private static final String ACCOUNT =
            "/account/{accountId}";

    private static final String REGION =
            ACCOUNT + "/region/{region}";

    private static final String TABLE =
            REGION + "/table/{tableName}";

    @GetMapping
    @Operation(summary = "List all synchronized DynamoDB tables")
    public List<AwsDynamoDbTableResponse> getAllTables() {

        return service.getAllTables();
    }

    @GetMapping("/id/{id}")
    public AwsDynamoDbTableResponse getById(
            @PathVariable Long id
    ) {

        return service.getById(id);
    }

    @GetMapping(ACCOUNT)
    public List<AwsDynamoDbTableResponse> getByAccount(
            @PathVariable Long accountId
    ) {

        return service.getByAccount(accountId);
    }

    @GetMapping(REGION)
    public List<AwsDynamoDbTableResponse> getByRegion(
            @PathVariable Long accountId,
            @PathVariable String region
    ) {

        return service.getByRegion(accountId, region);
    }

    @GetMapping(TABLE)
    public AwsDynamoDbTableResponse getTable(
            @PathVariable Long accountId,
            @PathVariable String region,
            @PathVariable String tableName
    ) {

        return service.getTable(
                accountId,
                region,
                tableName
        );
    }

    @GetMapping(TABLE + "/details")
    public AwsDynamoDbTableResponse getDetails(
            @PathVariable Long accountId,
            @PathVariable String region,
            @PathVariable String tableName
    ) {

        return service.getDetails(
                accountId,
                region,
                tableName
        );
    }

    @PostMapping(REGION + "/tables")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public AwsDynamoDbTableResponse createTable(
            @PathVariable Long accountId,
            @PathVariable String region,
            @Valid @RequestBody AwsDynamoDbCreateTableRequest request
    ) {

        return service.createTable(
                accountId,
                region,
                request
        );
    }

    @PatchMapping(TABLE)
    @ResponseStatus(HttpStatus.ACCEPTED)
    public AwsDynamoDbTableResponse updateTable(
            @PathVariable Long accountId,
            @PathVariable String region,
            @PathVariable String tableName,
            @Valid @RequestBody AwsDynamoDbUpdateTableRequest request
    ) {

        return service.updateTable(
                accountId,
                region,
                tableName,
                request
        );
    }

    @DeleteMapping(TABLE)
    @ResponseStatus(HttpStatus.ACCEPTED)
    public AwsDynamoDbTableResponse deleteTable(
            @PathVariable Long accountId,
            @PathVariable String region,
            @PathVariable String tableName,
            @RequestParam String confirmation
    ) {

        return service.deleteTable(
                accountId,
                region,
                tableName,
                confirmation
        );
    }

    @PostMapping(TABLE + "/sync")
    public AwsDynamoDbTableResponse syncTable(
            @PathVariable Long accountId,
            @PathVariable String region,
            @PathVariable String tableName
    ) {

        return service.syncTable(
                accountId,
                region,
                tableName
        );
    }

    @PostMapping(REGION + "/sync")
    public AwsDynamoDbSyncResponse syncRegion(
            @PathVariable Long accountId,
            @PathVariable String region,
            @RequestParam(defaultValue = "false")
            boolean removeMissing
    ) {

        return service.syncRegion(
                accountId,
                region,
                removeMissing
        );
    }

    @PostMapping(ACCOUNT + "/sync-all")
    public AwsDynamoDbSyncResponse syncAccount(
            @PathVariable Long accountId,
            @RequestParam(defaultValue = "false")
            boolean removeMissing
    ) {

        return service.syncAccount(
                accountId,
                removeMissing
        );
    }

    @PostMapping("/sync-all")
    public AwsDynamoDbSyncResponse syncAll(
            @RequestParam(defaultValue = "false")
            boolean removeMissing
    ) {

        return service.syncAll(removeMissing);
    }
}