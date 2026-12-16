export interface CdnRegion {
    provider: string;
    region: string;
}

export interface HuggingFaceBucket {
    id: number;
    accountId: string;
    internalId: string | null;

    bucketId: string;
    bucketName: string;

    owner: string;
    author: string | null;

    privateBucket: boolean | null;

    size: number | null;
    totalFiles: number | null;

    repoType: string | null;

    cdnRegions: CdnRegion[] | null;

    bucketUrl: string;
    bucketUri: string;

    bucketCreatedAt: string | null;
    bucketUpdatedAt: string | null;
    syncedAt: string | null;
}

export interface HuggingFaceBucketIdentifier {
    accountId: string;
    owner: string;
    bucketName: string;
}

export interface HuggingFaceBucketFile {
    type: string;
    path: string;

    size: number | null;
    xetHash: string | null;

    contentType: string | null;

    uploadedAt: string | null;

    mtime: number | null;
    mtimeNanos: number | null;
    mode: number | null;
}

export interface HuggingFaceBucketFilesRequest
    extends HuggingFaceBucketIdentifier {

    prefix?: string;
    recursive?: boolean;
}

export type BucketMetadata = Record<string, unknown>;


export interface HuggingFaceCreateBucketRequest {

    accountId: string;

    bucketName: string;

    private: boolean;

    region?: string;

    cdn?: HuggingFaceBucketCdnRegion[];

}

export type HuggingFaceCdnProvider = "gcp" | "aws";

export type HuggingFaceCdnRegionCode = "us" | "eu";

export interface HuggingFaceBucketCdnRegion {

    provider: HuggingFaceCdnProvider;

    region: HuggingFaceCdnRegionCode;

}

export interface HuggingFaceRenameBucketRequest
    extends HuggingFaceBucketIdentifier {

    newBucketName: string;

}