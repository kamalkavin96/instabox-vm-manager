package com.kamalkavin96.backend.huggingface.s3;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import java.time.OffsetDateTime;

@Entity
@Table(name="huggingface_s3_credentials")
@Getter @Setter @NoArgsConstructor
public class HuggingFaceS3CredentialsEntity {
    @Id @Column(name="account_id", length=255)
    private String accountId;
    @Column(name="access_key_id", nullable=false, length=255)
    private String accessKeyId;
    @com.fasterxml.jackson.annotation.JsonIgnore
    @Column(name="encrypted_secret", nullable=false, columnDefinition="TEXT")
    private String encryptedSecret;
    @Column(name="updated_at", nullable=false)
    private OffsetDateTime updatedAt;
}
