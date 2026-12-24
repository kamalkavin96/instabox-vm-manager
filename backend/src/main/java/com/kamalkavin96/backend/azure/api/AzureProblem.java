package com.kamalkavin96.backend.azure.api;
import org.springframework.http.HttpStatusCode;
import org.springframework.web.server.ResponseStatusException;
public final class AzureProblem extends ResponseStatusException {
    public AzureProblem(int status,String reason){super(HttpStatusCode.valueOf(status),reason);}
}
