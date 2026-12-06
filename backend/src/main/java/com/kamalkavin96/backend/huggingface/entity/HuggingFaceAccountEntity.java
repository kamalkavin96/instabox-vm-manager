package com.kamalkavin96.backend.huggingface.entity;

import java.time.OffsetDateTime;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.*;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.ToString;

@Entity
@Table(name = "huggingface_accounts")
@Data
@AllArgsConstructor
@NoArgsConstructor
public class HuggingFaceAccountEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "account_id", nullable = false, unique = true)
    private String accountId;

    @Column(name = "type")
    private String type;

    @Column(name = "name")
    private String name;

    @Column(name = "full_name")
    private String fullname;

    @Column(name = "email")
    private String email;

    @Column(name = "email_verified")
    private Boolean emailVerified;

    @Column(name = "can_pay")
    private Boolean canPay;

    @Column(name = "billing_mode")
    private String billingMode;

    @Column(name = "period_end")
    private Long periodEnd;

    @Column(name = "is_pro")
    private Boolean isPro;

    @Column(name = "avatar_url", length = 2048)
    private String avatarUrl;

    @JsonIgnore
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    @Column(name = "api_key", nullable = false, length = 2048)
    private String apiKey;

    @Column(name = "auth_type")
    private String authType;

    @Column(name = "token_display_name")
    private String tokenDisplayName;

    @Column(name = "token_role")
    private String tokenRole;

    @Column(name = "token_created_at")
    private OffsetDateTime tokenCreatedAt;

    @Column(name = "synced_at")
    private OffsetDateTime syncedAt;
}