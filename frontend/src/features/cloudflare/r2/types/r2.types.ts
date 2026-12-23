export interface CloudflareR2Bucket {
  id: number;
  accountId: string;
  bucketName: string;
  location: string | null;
  jurisdiction: string | null;
  bucketCreatedAt: string | null;
  bucketDetails: Record<string, unknown> | null;
  syncedAt: string | null;
}

export interface R2BucketIdentifier {
  accountId: string;
  bucketName: string;
}

export interface R2BucketCreateRequest {
  bucketName: string;
  location?: string;
  jurisdiction?: string;
}

export interface CreateR2BucketParams {
  accountId: string;
  body: R2BucketCreateRequest;
}

export interface SyncR2BucketsParams {
  accountId: string;
  removeMissing?: boolean;
}
