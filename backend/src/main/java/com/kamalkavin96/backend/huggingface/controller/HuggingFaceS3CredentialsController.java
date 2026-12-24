package com.kamalkavin96.backend.huggingface.controller;

import com.kamalkavin96.backend.huggingface.s3.HuggingFaceS3CredentialsService;
import com.kamalkavin96.backend.huggingface.s3.HuggingFaceS3RestClient;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceAccountRepository;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/huggingface/accounts/{accountId}/s3-credentials")
public class HuggingFaceS3CredentialsController {
    private final HuggingFaceS3CredentialsService credentials;
    private final HuggingFaceS3RestClient client;
    private final HuggingFaceAccountRepository accounts;
    public HuggingFaceS3CredentialsController(HuggingFaceS3CredentialsService credentials,HuggingFaceS3RestClient client,HuggingFaceAccountRepository accounts){
        this.credentials=credentials;this.client=client;this.accounts=accounts;
    }
    @GetMapping public ResponseEntity<?> status(@PathVariable String accountId){return response(credentials.status(accountId));}
    @PutMapping public ResponseEntity<?> save(@PathVariable String accountId,@RequestBody HuggingFaceS3CredentialsService.Input input){
        return response(credentials.save(accountId,input));
    }
    @DeleteMapping public ResponseEntity<?> delete(@PathVariable String accountId){credentials.remove(accountId);return response(Map.of("configured",false));}
    @PostMapping("/test") public ResponseEntity<?> test(@PathVariable String accountId){
        var account=accounts.findByAccountId(accountId).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Hugging Face account not found"));
        client.test(credentials.require(accountId),account.getName());
        return response(Map.of("available",true,"message","S3 gateway connection succeeded. Write access depends on the token scope."));
    }
    private static ResponseEntity<?> response(Object body){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);}
}
