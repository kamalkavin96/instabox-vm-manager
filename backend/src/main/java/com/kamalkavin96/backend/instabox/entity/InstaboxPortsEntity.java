package com.kamalkavin96.backend.instabox.entity;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.OffsetDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Entity
@Table(
    name = "instabox_ports",
    uniqueConstraints = {
        @UniqueConstraint( name = "uk_machine_port", columnNames = {"machine_id", "port_id"})
    }
)
public class InstaboxPortsEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @JsonIgnore
    private Long id;

    @JsonAlias("id")
    private String portId;

    @JsonProperty("machineId")
    private String machineId;

    @JsonProperty("port")
    private Integer portNumber;

    @JsonProperty("name")
    private String portName;

    @JsonProperty("url")
    private String url;

    @JsonProperty("protocol")
    private String protocol;

    @JsonProperty("createdAt")
    private OffsetDateTime createdAt;

    @JsonProperty("expiresAt")
    private OffsetDateTime expiresAt;

    @JsonProperty("access")
    private String access;
}
