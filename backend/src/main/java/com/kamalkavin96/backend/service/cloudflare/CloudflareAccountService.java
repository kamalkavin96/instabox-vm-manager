package com.kamalkavin96.backend.service.cloudflare;

import org.springframework.stereotype.Service;

import com.kamalkavin96.backend.repository.cloudflare.CloudflareAccountRepository;

import lombok.RequiredArgsConstructor;

@Service 
@RequiredArgsConstructor 
public class CloudflareAccountService {

    private CloudflareAccountRepository cloudflareAccountRepository;

    public void addCloudflareAccount(){
        // implement pending
    }

}
