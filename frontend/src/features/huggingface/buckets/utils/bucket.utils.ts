import type {
    HuggingFaceBucket,
    HuggingFaceBucketIdentifier,
} from "../types/bucket.types";

export const formatBytes = (
    bytes: number | null | undefined
): string => {

    if (bytes == null || !Number.isFinite(bytes) || bytes < 0) {
        return "N/A";
    }

    if (bytes === 0) {
        return "0 B";
    }

    const units = ["B", "KiB", "MiB", "GiB", "TiB", "PiB"];

    const index = Math.min(
        Math.max(0, Math.floor(Math.log(bytes) / Math.log(1024))),
        units.length - 1
    );

    const value = bytes / Math.pow(1024, index);

    return `${Number(value.toFixed(2))} ${units[index]}`;
};

export const formatDate = (
    value: string | null | undefined
): string => {

    if (!value) {
        return "Not available";
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "Not available"
        : date.toLocaleString();
};

export const getBucketIdentifier = (
    bucket: HuggingFaceBucket
): HuggingFaceBucketIdentifier => ({

    accountId: bucket.accountId,
    owner: bucket.owner,
    bucketName: bucket.bucketName,

});

export const getBucketDetailsPath = (
    bucket: HuggingFaceBucket
): string => {

    const { accountId, owner, bucketName } =
        getBucketIdentifier(bucket);

    return `/huggingface/buckets/${encodeURIComponent(accountId)}/${encodeURIComponent(owner)}/${encodeURIComponent(bucketName)}`;
};

export const getProviderName = (
    provider: string
): string => {

    const providers: Record<string, string> = {
        aws: "Amazon Web Services",
        gcp: "Google Cloud",
        azure: "Microsoft Azure",
    };

    return providers[provider.toLowerCase()] ?? provider;
};

export const getRegionName = (
    region: string
): string => {

    const regions: Record<string, string> = {
        us: "United States",
        eu: "Europe",
        asia: "Asia",
    };

    return regions[region.toLowerCase()] ?? region;
};

export const getFileName = (path: string): string => {

    return path.split("/").filter(Boolean).at(-1) ?? path;
};

export const isDirectory = (type: string): boolean => {

    return ["directory", "folder", "dir", "tree"]
        .includes(type.toLowerCase());
};