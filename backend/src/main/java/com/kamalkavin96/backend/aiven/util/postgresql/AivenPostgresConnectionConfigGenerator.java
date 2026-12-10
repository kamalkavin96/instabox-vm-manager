package com.kamalkavin96.backend.aiven.util.postgresql;

import com.kamalkavin96.backend.aiven.dto.api.postgresql.response.*;

import org.springframework.stereotype.Component;
import org.springframework.web.util.UriUtils;

import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class AivenPostgresConnectionConfigGenerator {

    /**
     * Generate a password-free JDBC URL.
     */
    public String generateJdbcUrl(

            String host,

            Integer port,

            String database) {

        return "jdbc:postgresql://"
                + host
                + ":"
                + port
                + "/"
                + encode(database)
                + "?sslmode=verify-full";
    }

    /**
     * Generate a password-free PostgreSQL URI.
     */
    public String generateConnectionUri(

            String host,

            Integer port,

            String database,

            String username) {

        return "postgresql://"
                + UriUtils.encodeUserInfo(
                        username,
                        StandardCharsets.UTF_8)
                + "@"
                + host
                + ":"
                + port
                + "/"
                + encode(database)
                + "?sslmode=verify-full";
    }

    /**
     * Generate application connection configurations.
     */
    public AivenPostgresConnectionConfigResponse generate(

            AivenPostgresConnectionResponse connection) {

        return new AivenPostgresConnectionConfigResponse(

                connection.serviceId(),

                connection.serviceName(),

                generateSpringBootYaml(),

                generateSpringBootProperties(),

                generatePython(),

                generateNodeJs(),

                generatePsql(),

                generateEnvironmentVariables(connection),

                generatePgAdmin(connection),

                generateDBeaver(connection));
    }

    private String generateSpringBootYaml() {

        return """
                spring:
                  datasource:
                    url: ${POSTGRES_JDBC_URL}
                    username: ${POSTGRES_USERNAME}
                    password: ${POSTGRES_PASSWORD}
                    driver-class-name: org.postgresql.Driver

                    hikari:
                      maximum-pool-size: 5
                      minimum-idle: 1
                      connection-timeout: 30000
                      data-source-properties:
                        sslrootcert: ${POSTGRES_CA_CERT_PATH}
                """;
    }

    private String generateSpringBootProperties() {

        return """
                spring.datasource.url=${POSTGRES_JDBC_URL}
                spring.datasource.username=${POSTGRES_USERNAME}
                spring.datasource.password=${POSTGRES_PASSWORD}
                spring.datasource.driver-class-name=org.postgresql.Driver

                spring.datasource.hikari.maximum-pool-size=5
                spring.datasource.hikari.minimum-idle=1
                spring.datasource.hikari.connection-timeout=30000
                spring.datasource.hikari.data-source-properties.sslrootcert=${POSTGRES_CA_CERT_PATH}
                """;
    }

    private String generatePython() {

        return """
                import os
                import psycopg

                with psycopg.connect(
                    host=os.environ["POSTGRES_HOST"],
                    port=int(os.environ["POSTGRES_PORT"]),
                    dbname=os.environ["POSTGRES_DATABASE"],
                    user=os.environ["POSTGRES_USERNAME"],
                    password=os.environ["POSTGRES_PASSWORD"],
                    sslmode="verify-full",
                    sslrootcert=os.environ["POSTGRES_CA_CERT_PATH"]
                ) as conn:

                    with conn.cursor() as cursor:
                        cursor.execute("SELECT version()")
                        print(cursor.fetchone())
                """;
    }

    private String generateNodeJs() {

        return """
                import pg from "pg";
                import fs from "node:fs";

                const client = new pg.Client({
                    host: process.env.POSTGRES_HOST,
                    port: Number(process.env.POSTGRES_PORT),
                    database: process.env.POSTGRES_DATABASE,
                    user: process.env.POSTGRES_USERNAME,
                    password: process.env.POSTGRES_PASSWORD,
                    ssl: {
                        rejectUnauthorized: true,
                        ca: fs.readFileSync(
                            process.env.POSTGRES_CA_CERT_PATH,
                            "utf8"
                        )
                    }
                });

                await client.connect();

                try {
                    const result = await client.query(
                        "SELECT version()"
                    );

                    console.log(result.rows);
                } finally {
                    await client.end();
                }
                """;
    }

    private String generatePsql() {

        return """
                PGHOST="$POSTGRES_HOST" \\
                PGPORT="$POSTGRES_PORT" \\
                PGDATABASE="$POSTGRES_DATABASE" \\
                PGUSER="$POSTGRES_USERNAME" \\
                PGSSLMODE=verify-full \\
                PGSSLROOTCERT="$POSTGRES_CA_CERT_PATH" \\
                psql -W
                """;
    }

    private String generateEnvironmentVariables(

            AivenPostgresConnectionResponse connection) {

        return """
                POSTGRES_HOST=%s
                POSTGRES_PORT=%s
                POSTGRES_DATABASE=%s
                POSTGRES_USERNAME=%s
                POSTGRES_PASSWORD=
                POSTGRES_JDBC_URL=%s
                POSTGRES_CA_CERT_PATH=./ca.pem
                """.formatted(

                shellQuote(connection.host()),

                connection.port(),

                shellQuote(connection.database()),

                shellQuote(connection.username()),

                shellQuote(connection.jdbcUrl()));
    }

    private Map<String, Object> generatePgAdmin(

            AivenPostgresConnectionResponse connection) {

        Map<String, Object> configuration = new LinkedHashMap<>();

        configuration.put("name", connection.serviceName());

        configuration.put("host", connection.host());

        configuration.put("port", connection.port());

        configuration.put("maintenanceDatabase", connection.database());

        configuration.put("username", connection.username());

        configuration.put("sslMode", "verify-full");

        configuration.put("rootCertificate", "ca.pem");

        configuration.put("passwordRequired", true);

        return configuration;
    }

    private Map<String, Object> generateDBeaver(

            AivenPostgresConnectionResponse connection) {

        Map<String, Object> configuration = new LinkedHashMap<>();

        configuration.put("driver", "PostgreSQL");

        configuration.put("host", connection.host());

        configuration.put("port", connection.port());

        configuration.put("database", connection.database());

        configuration.put("username", connection.username());

        configuration.put("jdbcUrl", connection.jdbcUrl());

        configuration.put("sslMode", "verify-full");

        configuration.put("rootCertificate", "ca.pem");

        configuration.put("passwordRequired", true);

        return configuration;
    }

    private String encode(String value) {

        return UriUtils.encodePathSegment(
                value,
                StandardCharsets.UTF_8);
    }

    private String shellQuote(String value) {

        return "'" + value.replace("'", "'\"'\"'") + "'";
    }
}