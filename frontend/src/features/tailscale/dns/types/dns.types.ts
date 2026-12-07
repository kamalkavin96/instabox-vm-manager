export interface TailscaleDnsConfig {
    id: number | null;
    accountId: number;
    tailnet: string;
    magicDnsEnabled: boolean | null;
    nameservers: string[];
    searchPaths: string[];
    splitDns: Record<string, string[]>;
    preferences: Record<string, unknown>;
    createdAt: string | null;
    updatedAt: string | null;
    syncedAt: string | null;
}

export interface NameserversRequest {
    dns: string[];
}

export interface DnsPreferencesRequest {
    magicDNS: boolean;
}

export interface SearchPathsRequest {
    searchPaths: string[];
}

export interface SplitDnsRequest {
    domains: Record<string, string[]>;
}

export interface DnsUpdateArgs<T> {
    accountId: number;
    body: T;
}

export interface SplitDnsDomainArgs {
    accountId: number;
    domain: string;
}

export interface SplitDnsDomainUpdateArgs
    extends SplitDnsDomainArgs {

    body: NameserversRequest;
}

export interface DnsSyncResponse {

    status:
        | "EMPTY"
        | "SUCCESS"
        | "FAILED"
        | "PARTIAL_SUCCESS";

    totalAccounts: number;
    successfulAccounts: number;
    failedAccounts: number;

    failures: {
        accountId: number;
        accountName: string;
        message: string;
    }[];
}