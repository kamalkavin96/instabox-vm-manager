package com.kamalkavin96.backend.hosting.api;
import org.springframework.http.HttpStatusCode;
import org.springframework.web.server.ResponseStatusException;
public final class HostingProblem extends ResponseStatusException {
    public HostingProblem(int status,String message){super(HttpStatusCode.valueOf(status),message);}
}
