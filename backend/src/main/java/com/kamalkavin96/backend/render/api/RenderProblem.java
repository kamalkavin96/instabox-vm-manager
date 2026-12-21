package com.kamalkavin96.backend.render.api;
import org.springframework.http.HttpStatusCode;
import org.springframework.web.server.ResponseStatusException;
public class RenderProblem extends ResponseStatusException {
    public RenderProblem(int status, String message) { super(HttpStatusCode.valueOf(status), message); }
}
