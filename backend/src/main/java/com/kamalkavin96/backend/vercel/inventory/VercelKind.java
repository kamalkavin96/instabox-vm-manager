package com.kamalkavin96.backend.vercel.inventory;

public enum VercelKind {
    TEAM, PROJECT, DEPLOYMENT, DOMAIN, ENVIRONMENT;
    public VercelKind parent() {
        return switch(this) {
            case TEAM -> null;
            case PROJECT -> TEAM;
            case DEPLOYMENT, DOMAIN, ENVIRONMENT -> PROJECT;
        };
    }
}
