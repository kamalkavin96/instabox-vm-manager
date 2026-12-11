package com.kamalkavin96.backend.aiven.entity;

import java.time.Instant;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.*;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "aiven_account")
@Getter
@Setter
@NoArgsConstructor
public class AivenAccountEntity extends AivenBaseEntity {

    @Column(name = "user_id", nullable = false, unique = true)
    private String userId;

    private String realName;

    @Column(name = "email")
    private String user;

    private String state;

    private String tenant;

    private Instant createTime;

    private String country;

    private String department;

    private String jobTitle;

    @JsonIgnore
    @Column(columnDefinition = "TEXT", nullable = false)
    private String encryptedApiToken;

    private Instant syncedAt;
}