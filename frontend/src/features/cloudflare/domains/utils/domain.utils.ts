import type {
    CloudflareDomain,
    DomainIdentifier,
} from "../types/domain.types";

export {

    formatDate,

    copyToClipboard,

    getErrorMessage,

} from "../../accounts/utils/account.utils";

export function getDaysUntilExpiry(
    expiresAt: string | null
): number | null {

    if (!expiresAt) return null;

    const timestamp = new Date(expiresAt).getTime();

    if (Number.isNaN(timestamp)) return null;

    return Math.ceil(
        (timestamp - Date.now()) / 86_400_000
    );
}

export function isExpiringSoon(
    domain: CloudflareDomain,
    days = 30
): boolean {

    const remaining =
        getDaysUntilExpiry(domain.domainExpiresAt);

    return remaining !== null
        && remaining >= 0
        && remaining <= days;
}

export function getDomainRoute({
    accountId,
    domainName,
}: DomainIdentifier) {

    return `/cloudflare/domains/${encodeURIComponent(accountId)}/${encodeURIComponent(domainName)}`;
}

export function formatDomainPrice(
    amount: string | number,
    currency = "USD"
) {

    const value = Number(amount);

    if (!Number.isFinite(value)) return "—";

    try {

        return new Intl.NumberFormat("en-US", {

            style: "currency",

            currency,

        }).format(value);

    } catch {

        return `${value} ${currency}`;
    }
}

export function formatPriceWithINR(
    amount: string | number,
    currency: string
) {

    const price = formatDomainPrice(amount, currency);

    // Optional configured exchange rate.
    // This must not be represented as a live exchange rate.

    const usdToInr = Number(
        import.meta.env.VITE_USD_INR_RATE
    );

    if (
        currency !== "USD"
        || !Number.isFinite(usdToInr)
        || usdToInr <= 0
    ) {

        return price;
    }

    const inr = new Intl.NumberFormat("en-IN", {

        style: "currency",

        currency: "INR",

    }).format(Number(amount) * usdToInr);

    return `${price} / ≈ ${inr}`;
}