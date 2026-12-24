package com.kamalkavin96.backend.huggingface.s3;

import org.springframework.data.jpa.repository.JpaRepository;

public interface HuggingFaceS3CredentialsRepository extends JpaRepository<HuggingFaceS3CredentialsEntity,String> {}
