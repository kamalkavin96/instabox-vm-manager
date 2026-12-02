package com.kamalkavin96.backend.ssh.exception;

import org.springframework.context.MessageSourceResolvable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;

import java.io.IOException;
import java.time.Instant;
import java.util.NoSuchElementException;

@RestControllerAdvice
public class SshExceptionHandler {

    @ExceptionHandler(VmUnavailableException.class)
    public ResponseEntity<ApiError> unavailable(VmUnavailableException e) {
        return respond(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage(), e.getVmStatus());
    }

    @ExceptionHandler(VmBusyException.class)
    public ResponseEntity<ApiError> busy(VmBusyException e) {
        return respond(HttpStatus.TOO_MANY_REQUESTS, e.getMessage(), null);
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<ApiError> notFound(NoSuchElementException e) {
        return respond(HttpStatus.NOT_FOUND, e.getMessage(), null);
    }

    @ExceptionHandler({IllegalArgumentException.class, HttpMessageNotReadableException.class})
    public ResponseEntity<ApiError> badRequest(Exception e) {
        String message = e instanceof HttpMessageNotReadableException ? "Malformed request body" : e.getMessage();
        return respond(HttpStatus.BAD_REQUEST, message, null);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> invalidBody(MethodArgumentNotValidException e) {
        var errors = e.getBindingResult().getFieldErrors().stream().map(f -> f.getField() + ": " + f.getDefaultMessage()).toList();
        return respond(HttpStatus.BAD_REQUEST, "Validation failed", errors);
    }

    @ExceptionHandler(HandlerMethodValidationException.class)
    public ResponseEntity<ApiError> invalidParams(HandlerMethodValidationException e) {
        var errors = e.getAllErrors().stream().map(MessageSourceResolvable::getDefaultMessage).toList();
        return respond(HttpStatus.BAD_REQUEST, "Validation failed", errors);
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ApiError> unavailableState(IllegalStateException e) {
        return respond(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage(), null);
    }

    @ExceptionHandler(IOException.class)
    public ResponseEntity<ApiError> sshFailure(IOException e) {
        return respond(HttpStatus.BAD_GATEWAY, "SSH command or connection failed: " + e.getMessage(), null);
    }

    private ResponseEntity<ApiError> respond(HttpStatus status, String message, Object details) {
        var body = new ApiError(Instant.now(), status.value(), status.getReasonPhrase(), message == null ? "Unknown error" : message, details);
        return ResponseEntity.status(status).body(body);
    }
}
