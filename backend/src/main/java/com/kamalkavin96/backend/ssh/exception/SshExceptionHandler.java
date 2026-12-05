package com.kamalkavin96.backend.ssh.exception;

import com.kamalkavin96.backend.ssh.controller.*;

import jakarta.validation.ConstraintViolationException;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.util.NoSuchElementException;

@RestControllerAdvice(
        assignableTypes = {
                SshConnectionController.class,
                SshCommandController.class,
                SshShellController.class
        }
)
public class SshExceptionHandler {

    @ExceptionHandler(NoSuchElementException.class)
    public ProblemDetail notFound(
            NoSuchElementException exception) {

        return problem(
                HttpStatus.NOT_FOUND,
                "SSH connection not found",
                exception.getMessage()
        );
    }

    @ExceptionHandler(VmBusyException.class)
    public ProblemDetail busy(VmBusyException exception) {

        return problem(
                HttpStatus.TOO_MANY_REQUESTS,
                "SSH connection busy",
                exception.getMessage()
        );
    }

    @ExceptionHandler(VmUnavailableException.class)
    public ProblemDetail unavailable(
            VmUnavailableException exception) {

        return problem(
                HttpStatus.SERVICE_UNAVAILABLE,
                "SSH connection unavailable",
                exception.getMessage()
        );
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ProblemDetail invalid(
            IllegalArgumentException exception) {

        return problem(
                HttpStatus.BAD_REQUEST,
                "Invalid SSH request",
                "Check the supplied SSH configuration or command"
        );
    }

    @ExceptionHandler({
            ConstraintViolationException.class,
            MethodArgumentNotValidException.class
    })
    public ProblemDetail validation(Exception exception) {

        return problem(
                HttpStatus.BAD_REQUEST,
                "Validation failed",
                "One or more SSH request fields are invalid"
        );
    }

    @ExceptionHandler(IllegalStateException.class)
    public ProblemDetail conflict(
            IllegalStateException exception) {

        return problem(
                HttpStatus.CONFLICT,
                "SSH operation conflict",
                "The operation is not available in the current state"
        );
    }

    @ExceptionHandler(IOException.class)
    public ProblemDetail ioFailure(IOException exception) {

        return problem(
                HttpStatus.BAD_GATEWAY,
                "SSH operation failed",
                "Unable to complete the remote SSH operation"
        );
    }

    private ProblemDetail problem(
            HttpStatus status,
            String title,
            String detail) {

        ProblemDetail problem =
                ProblemDetail.forStatusAndDetail(
                        status,
                        detail
                );

        problem.setTitle(title);

        return problem;
    }
}