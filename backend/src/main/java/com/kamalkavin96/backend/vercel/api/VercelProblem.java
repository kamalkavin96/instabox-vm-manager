package com.kamalkavin96.backend.vercel.api;

import org.springframework.http.HttpStatusCode;
import org.springframework.web.server.ResponseStatusException;

public class VercelProblem extends ResponseStatusException {
    public VercelProblem(int status, String message) {
        super(HttpStatusCode.valueOf(status), message);
    }
}
