package com.kamalkavin96.backend.repository.cloudflare;

import org.springframework.data.jpa.repository.JpaRepository;

import com.kamalkavin96.backend.entity.cloudflare.CloudflareAccount;

public interface CloudflareAccountRepository extends JpaRepository<CloudflareAccount, Long>{

}
