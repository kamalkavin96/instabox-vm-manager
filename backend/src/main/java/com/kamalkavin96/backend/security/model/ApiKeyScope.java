package com.kamalkavin96.backend.security.model;

import java.util.Arrays;
import java.util.Optional;

/** Immutable scope identifiers stored independently from API key hashes. */
public enum ApiKeyScope {
    INVENTORY_READ("inventory:read", "Inventory read", false, "Read selected inventory lists only; no file reads, commands or credentials."),
    INSTABOX_MANAGE("instabox:manage", "Instabox management", true, "Machines, Docker, SSH configuration, ports, files and Instabox secrets."),
    SSH_MANAGE("ssh:manage", "SSH management", true, "SSH REST operations and command execution."),
    ORACLE_MANAGE("oracle:manage", "Oracle management", true, "OCI resources, credentials, SSH workspace and files."),
    CLOUDFLARE_MANAGE("cloudflare:manage", "Cloudflare management", true, "DNS, tunnels, Workers, R2 and Cloudflare account operations."),
    HUGGINGFACE_MANAGE("huggingface:manage", "Hugging Face management", true, "Spaces, repositories, files, buckets and credentials."),
    AWS_MANAGE("aws:manage", "AWS management", true, "AWS credentials and DynamoDB operations."),
    GCP_MANAGE("gcp:manage", "Google Cloud management", true, "Google Cloud organization, project and credentials operations."),
    AIVEN_MANAGE("aiven:manage", "Aiven management", true, "Aiven accounts, projects and services."),
    MONGODB_MANAGE("mongodb:manage", "MongoDB Atlas management", true, "Atlas clusters, databases, connections and credentials."),
    RENDER_MANAGE("render:manage", "Render management", true, "Render resources, credentials and deployments."),
    VERCEL_MANAGE("vercel:manage", "Vercel management", true, "Vercel resources, credentials and deployments."),
    AZURE_MANAGE("azure:manage", "Azure management", true, "Azure targets, credentials and operations."),
    AMPLIFY_MANAGE("amplify:manage", "Amplify management", true, "Amplify apps, deployments and credentials."),
    KOYEB_MANAGE("koyeb:manage", "Koyeb management", true, "Koyeb apps, services and credentials."),
    TAILSCALE_MANAGE("tailscale:manage", "Tailscale management", true, "Devices, DNS, auth keys and account operations."),
    TOOLS_MANAGE("tools:manage", "Tools management", true, "Application inventory and useful-app settings.");

    private final String id;
    private final String label;
    private final boolean privileged;
    private final String description;
    ApiKeyScope(String id, String label, boolean privileged, String description) {
        this.id=id; this.label=label; this.privileged=privileged; this.description=description;
    }
    public String id() { return id; }
    public String label() { return label; }
    public boolean privileged() { return privileged; }
    public String description() { return description; }
    public static Optional<ApiKeyScope> fromId(String id) {
        return Arrays.stream(values()).filter(scope -> scope.id.equals(id)).findFirst();
    }
}
