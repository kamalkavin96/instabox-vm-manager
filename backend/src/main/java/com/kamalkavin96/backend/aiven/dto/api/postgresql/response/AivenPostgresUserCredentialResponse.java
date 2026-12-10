package com.kamalkavin96.backend.aiven.dto.api.postgresql.response;

import com.kamalkavin96.backend.aiven.dto.client.postgresql.response.AivenPostgresUserDto;

public record AivenPostgresUserCredentialResponse(

        Long serviceId,

        String username,

        String password,

        String passwordEncryptionType,

        boolean passwordAvailable

) {

    public static AivenPostgresUserCredentialResponse from(

            Long serviceId,

            AivenPostgresUserDto user) {

        return new AivenPostgresUserCredentialResponse(

                serviceId,

                user.username(),

                user.password(),

                user.passwordEncryptionType(),

                user.password() != null &&
                        !user.password().isBlank()
        );
    }

    @Override
    public String toString() {

        return "AivenPostgresUserCredentialResponse[username=" +
                username + ", password=REDACTED]";
    }
}