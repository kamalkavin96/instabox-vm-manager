export const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL?.trim() || "/api/v1"
).replace(/\/+$/, "");

export const WS_BASE_URL = (
    import.meta.env.VITE_WS_BASE_URL?.trim() || window.location.origin
).replace(/\/+$/, "");

export function getWebSocketUrl(path: string): string {

    const normalizedPath = path.startsWith("/")
        ? path
        : `/${path}`;

    const url = new URL(
        `${WS_BASE_URL}${normalizedPath}`,
        window.location.origin
    );

    if (url.protocol === "https:") {
        url.protocol = "wss:";
    } else if (url.protocol === "http:") {
        url.protocol = "ws:";
    }

    return url.toString();
}