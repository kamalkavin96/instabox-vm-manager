package com.kamalkavin96.backend.aiven.dto.sync;

public record AivenPersistenceResult(

        int accounts,

        int organizations,

        int projects,

        int services

) {

    public static AivenPersistenceResult empty() {

        return new AivenPersistenceResult(
                0,
                0,
                0,
                0);
    }

    public AivenPersistenceResult merge(
            AivenPersistenceResult other) {

        return new AivenPersistenceResult(

                accounts + other.accounts(),

                organizations + other.organizations(),

                projects + other.projects(),

                services + other.services());
    }

    public int total() {

        return accounts
                + organizations
                + projects
                + services;
    }
}