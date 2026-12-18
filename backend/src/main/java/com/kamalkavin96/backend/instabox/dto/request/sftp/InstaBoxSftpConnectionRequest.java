package com.kamalkavin96.backend.instabox.dto.request.sftp;

public record InstaBoxSftpConnectionRequest(

        String host,
        Integer port,
        String username,
        String secretKey
    ) {}
