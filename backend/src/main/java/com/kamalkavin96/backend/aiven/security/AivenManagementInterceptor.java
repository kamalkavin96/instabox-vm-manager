package com.kamalkavin96.backend.aiven.security;

import java.util.Set;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import com.kamalkavin96.backend.aiven.service.AivenOperationLock;
import com.kamalkavin96.backend.aiven.service.AivenOperationLock.ActiveOperation;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class AivenManagementInterceptor implements HandlerInterceptor {

    private static final String LOCK_ATTRIBUTE =
            AivenManagementInterceptor.class.getName()
                    + ".ACTIVE_OPERATION";

    private static final Set<String> MUTATION_METHODS =
            Set.of("POST", "PUT", "PATCH", "DELETE");

    private final AivenOperationLock operationLock;

    // =========================================================
    // BEFORE CONTROLLER EXECUTION
    // =========================================================

    @Override
    public boolean preHandle(
            HttpServletRequest request,
            HttpServletResponse response,
            Object handler
    ) {

        if (!MUTATION_METHODS.contains(request.getMethod())) {
            return true;
        }

        String operationName =
                request.getMethod()
                        + " "
                        + request.getRequestURI();

        ActiveOperation operation =
                operationLock.acquire(operationName);

        request.setAttribute(
                LOCK_ATTRIBUTE,
                operation
        );

        return true;
    }

    // =========================================================
    // AFTER CONTROLLER EXECUTION
    // =========================================================

    @Override
    public void afterCompletion(
            HttpServletRequest request,
            HttpServletResponse response,
            Object handler,
            Exception exception
    ) {

        Object attribute =
                request.getAttribute(LOCK_ATTRIBUTE);

        if (attribute instanceof ActiveOperation operation) {

            operationLock.release(operation);

            request.removeAttribute(LOCK_ATTRIBUTE);
        }
    }
}