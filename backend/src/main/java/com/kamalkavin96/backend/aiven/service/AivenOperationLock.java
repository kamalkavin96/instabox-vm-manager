package com.kamalkavin96.backend.aiven.service;

import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.exception.AivenException;

import lombok.extern.slf4j.Slf4j;

@Component
@Slf4j
public class AivenOperationLock {

    private final AtomicReference<ActiveOperation> activeOperation = new AtomicReference<>();

    // =========================================================
    // ACQUIRE LOCK
    // =========================================================

    public ActiveOperation acquire(String operationName) {

        ActiveOperation operation = new ActiveOperation(

                UUID.randomUUID(),

                operationName,

                Instant.now());

        if (!activeOperation.compareAndSet(null, operation)) {

            throw new AivenException(
                    AivenErrorCode.OPERATION_IN_PROGRESS);
        }

        log.debug(
                "Aiven operation lock acquired. ID: {}",
                operation.id());

        return operation;
    }

    // =========================================================
    // RELEASE LOCK
    // =========================================================

    public void release(ActiveOperation operation) {

        if (operation == null) {
            return;
        }

        boolean released = activeOperation.compareAndSet(
                operation,
                null);

        if (released) {

            log.debug(
                    "Aiven operation lock released. ID: {}",
                    operation.id());
        }
    }

    // =========================================================
    // CHECK OPERATION STATUS
    // =========================================================

    public boolean isBusy() {

        return activeOperation.get() != null;
    }

    public ActiveOperation getActiveOperation() {

        return activeOperation.get();
    }

    // =========================================================
    // ACTIVE OPERATION
    // =========================================================

    public record ActiveOperation(

            UUID id,

            String operationName,

            Instant startedAt

    ) {
    }
}