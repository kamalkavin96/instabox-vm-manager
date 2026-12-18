package com.kamalkavin96.backend.instabox.dto.request.ssh;

public record InstaBoxSshConnectionRequest(

        String host,
        Integer port,
        String username,
        String secretKey
    ) {}
