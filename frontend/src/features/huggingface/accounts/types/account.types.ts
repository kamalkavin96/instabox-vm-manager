export interface HuggingFaceAccount {
    id: number;
    accountId: string;
    name: string;
    fullname: string;
    email: string;
    avatarUrl: string | null;
    emailVerified: boolean | null;
    isPro: boolean | null;
    canPay: boolean | null;
    billingMode: string | null;
    tokenDisplayName: string | null;
    tokenRole: string | null;
    syncedAt: string | null;
}

export interface AddHuggingFaceAccountRequest {
    apiKey: string;
}