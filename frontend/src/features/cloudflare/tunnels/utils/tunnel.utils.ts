import { toast } from "sonner";

export {
    formatDate,
    getErrorMessage,
    copyToClipboard,
} from "../../accounts/utils/account.utils";

export function formatTunnelStatus(
    status?: string | null
): string {

    if (!status) {
        return "Unknown";
    }

    return status.charAt(0).toUpperCase()
        + status.slice(1);
}

export function formatConfigSource(
    source?: string | null
): string {

    switch (source) {

        case "cloudflare":
            return "Remotely managed";

        case "local":
            return "Locally managed";

        default:
            return source ?? "Unknown";
    }
}

export function formatTunnelType(
    type?: string | null
): string {

    switch (type) {

        case "cfd_tunnel":
            return "Cloudflared";

        case "warp_connector":
            return "WARP Connector";

        default:
            return type ?? "Unknown";
    }
}

export function getDockerCommand(): string {

    return [
        "docker run -d \\",
        "  --name cloudflared \\",
        "  --restart unless-stopped \\",
        "  --network host \\",
        "  -e TUNNEL_TOKEN \\",
        "  cloudflare/cloudflared:latest \\",
        "  tunnel --no-autoupdate run",
    ].join("\n");
}

export function getDockerCompose(): string {

    return [
        "services:",
        "  cloudflared:",
        "    image: cloudflare/cloudflared:latest",
        "    container_name: cloudflared",
        "    restart: unless-stopped",
        "    network_mode: host",
        "    environment:",
        "      TUNNEL_TOKEN: ${TUNNEL_TOKEN}",
        "    command: tunnel --no-autoupdate run",
    ].join("\n");
}

export async function copySecret(
    secret: string
): Promise<void> {

    try {

        await navigator.clipboard.writeText(secret);

        toast.success("Token copied to clipboard");

    } catch {

        toast.error("Unable to copy token");
    }
}