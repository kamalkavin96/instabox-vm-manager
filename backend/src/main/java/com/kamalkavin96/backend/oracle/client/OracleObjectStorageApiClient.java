package com.kamalkavin96.backend.oracle.client;

import com.kamalkavin96.backend.oracle.config.OracleClientFactory;
import com.kamalkavin96.backend.oracle.services.OracleCredentialService;
import com.kamalkavin96.backend.oracle.entity.OracleBucketEntity;
import com.kamalkavin96.backend.oracle.mapper.OracleBucketMapper;
import com.kamalkavin96.backend.oracle.dto.request.objectstorage.*;
import com.kamalkavin96.backend.oracle.dto.response.objectstorage.*;

import com.oracle.bmc.objectstorage.ObjectStorageClient;
import com.oracle.bmc.objectstorage.model.*;
import com.oracle.bmc.objectstorage.requests.*;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.ContentDisposition;

import jakarta.servlet.http.HttpServletResponse;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Component
@RequiredArgsConstructor
public class OracleObjectStorageApiClient {

    private final OracleClientFactory clientFactory;

    private final OracleCredentialService credentialService;


    private ObjectStorageClient client(
            String tenancyId,
            String region) {

        return clientFactory.createObjectStorageClient(

                credentialService.getAuthenticationProvider(
                        tenancyId
                ),

                region
        );
    }


    private ObjectStorageClient client(
            OracleBucketEntity bucket) {

        return client(
                bucket.getTenancyId(),
                bucket.getRegion()
        );
    }


    // ==================================================
    // NAMESPACE
    // ==================================================

    public String getNamespace(
            String tenancyId,
            String region) {

        try (ObjectStorageClient client =
                     client(tenancyId, region)) {

            return client.getNamespace(

                    GetNamespaceRequest.builder()
                            .build()

            ).getValue();
        }
    }


    // ==================================================
    // LIST BUCKETS
    // ==================================================

    public List<OracleBucketEntity> listBuckets(

            String tenancyId,

            String compartmentId,

            String region,

            String namespace) {

        List<OracleBucketEntity> buckets =
                new ArrayList<>();

        Set<String> seenPages = new HashSet<>();

        try (ObjectStorageClient client =
                     client(tenancyId, region)) {

            String page = null;

            do {

                var response = client.listBuckets(

                        ListBucketsRequest.builder()

                                .namespaceName(namespace)

                                .compartmentId(compartmentId)

                                .page(page)

                                .limit(100)

                                .build()
                );

                for (BucketSummary summary :
                        response.getItems()) {

                    Bucket bucket = getBucket(

                            client,

                            namespace,

                            summary.getName()
                    );

                    buckets.add(

                            OracleBucketMapper.toEntity(

                                    tenancyId,

                                    region,

                                    bucket
                            )
                    );
                }

                page = response.getOpcNextPage();

                if (page != null && !seenPages.add(page)) {

                    throw new IllegalStateException(
                            "Repeated OCI pagination token"
                    );
                }

            } while (page != null && !page.isBlank());
        }

        return buckets;
    }


    // ==================================================
    // GET BUCKET
    // ==================================================

    private Bucket getBucket(

            ObjectStorageClient client,

            String namespace,

            String bucketName) {

        return client.getBucket(

                GetBucketRequest.builder()

                        .namespaceName(namespace)

                        .bucketName(bucketName)

                        .fields(List.of(
                                GetBucketRequest.Fields.ApproximateCount,
                                GetBucketRequest.Fields.ApproximateSize
                        ))

                        .build()

        ).getBucket();
    }


    public OracleBucketEntity getBucket(
            OracleBucketEntity existing) {

        try (ObjectStorageClient client =
                     client(existing)) {

            return OracleBucketMapper.toEntity(

                    existing.getTenancyId(),

                    existing.getRegion(),

                    getBucket(

                            client,

                            existing.getNamespaceName(),

                            existing.getBucketName()
                    )
            );
        }
    }


    // ==================================================
    // CREATE BUCKET
    // ==================================================

    public OracleBucketEntity createBucket(

            String tenancyId,

            OracleBucketCreateRequest request) {

        try (ObjectStorageClient client =
                     client(tenancyId, request.region())) {

            String namespace = client.getNamespace(

                    GetNamespaceRequest.builder().build()

            ).getValue();

            var builder = CreateBucketDetails.builder()

                    .name(request.bucketName())

                    .compartmentId(request.compartmentId())

                    .publicAccessType(
                            CreateBucketDetails.PublicAccessType.NoPublicAccess
                    )

                    .storageTier(

                            "Archive".equals(request.storageTier())

                                    ? CreateBucketDetails.StorageTier.Archive

                                    : CreateBucketDetails.StorageTier.Standard
                    )

                    .versioning(

                            Boolean.TRUE.equals(request.versioningEnabled())

                                    ? CreateBucketDetails.Versioning.Enabled

                                    : CreateBucketDetails.Versioning.Disabled
                    )

                    .objectEventsEnabled(

                            Boolean.TRUE.equals(
                                    request.objectEventsEnabled()
                            )
                    );

            if (request.kmsKeyId() != null) {

                builder.kmsKeyId(request.kmsKeyId());
            }

            if (request.metadata() != null) {

                builder.metadata(request.metadata());
            }

            if (request.freeformTags() != null) {

                builder.freeformTags(request.freeformTags());
            }

            if (request.definedTags() != null) {

                builder.definedTags(request.definedTags());
            }

            Bucket bucket = client.createBucket(

                    CreateBucketRequest.builder()

                            .namespaceName(namespace)

                            .createBucketDetails(builder.build())

                            .build()

            ).getBucket();

            return OracleBucketMapper.toEntity(

                    tenancyId,

                    request.region(),

                    bucket
            );
        }
    }


    // ==================================================
    // UPDATE BUCKET
    // ==================================================

    public OracleBucketEntity updateBucket(

            OracleBucketEntity existing,

            OracleBucketUpdateRequest request) {

        try (ObjectStorageClient client =
                     client(existing)) {

            Bucket current = getBucket(

                    client,

                    existing.getNamespaceName(),

                    existing.getBucketName()
            );

            var builder = UpdateBucketDetails.builder();

            if (request.versioning() != null) {

                builder.versioning(

                        "Enabled".equals(request.versioning())

                                ? UpdateBucketDetails.Versioning.Enabled

                                : UpdateBucketDetails.Versioning.Suspended
                );
            }

            if (request.objectEventsEnabled() != null) {

                builder.objectEventsEnabled(
                        request.objectEventsEnabled()
                );
            }

            if (request.metadata() != null) {

                builder.metadata(request.metadata());
            }

            if (request.freeformTags() != null) {

                builder.freeformTags(request.freeformTags());
            }

            if (request.definedTags() != null) {

                builder.definedTags(request.definedTags());
            }

            Bucket bucket = client.updateBucket(

                    UpdateBucketRequest.builder()

                            .namespaceName(existing.getNamespaceName())

                            .bucketName(existing.getBucketName())

                            .ifMatch(current.getEtag())

                            .updateBucketDetails(builder.build())

                            .build()

            ).getBucket();

            return OracleBucketMapper.toEntity(

                    existing.getTenancyId(),

                    existing.getRegion(),

                    bucket
            );
        }
    }


    // ==================================================
    // DELETE BUCKET
    // ==================================================

    public void deleteBucket(
            OracleBucketEntity bucket) {

        try (ObjectStorageClient client = client(bucket)) {

            var current = getBucket(

                    client,

                    bucket.getNamespaceName(),

                    bucket.getBucketName()
            );

            client.deleteBucket(

                    DeleteBucketRequest.builder()

                            .namespaceName(bucket.getNamespaceName())

                            .bucketName(bucket.getBucketName())

                            .ifMatch(current.getEtag())

                            .build()
            );
        }
    }


    // ==================================================
    // LIST OBJECTS
    // ==================================================

    public OracleObjectListResponse listObjects(

            OracleBucketEntity bucket,

            String prefix,

            String start,

            boolean recursive,

            int limit) {

        try (ObjectStorageClient client = client(bucket)) {

            var builder = ListObjectsRequest.builder()

                    .namespaceName(bucket.getNamespaceName())

                    .bucketName(bucket.getBucketName())

                    .prefix(prefix)

                    .start(start)

                    .limit(Math.min(Math.max(limit, 1), 1000))

                    .fields(
                            "name,size,etag,timeCreated,timeModified,"
                                    + "storageTier,archivalState"
                    );

            if (!recursive) {

                builder.delimiter("/");
            }

            var result = client.listObjects(

                    builder.build()

            ).getListObjects();

            return new OracleObjectListResponse(

                    result.getObjects().stream()

                            .map(OracleBucketMapper::toObjectResponse)

                            .toList(),

                    result.getPrefixes() == null

                            ? List.of()

                            : result.getPrefixes(),

                    result.getNextStartWith()
            );
        }
    }


    // ==================================================
    // UPLOAD OBJECT
    // ==================================================

    public void uploadObject(

            OracleBucketEntity bucket,

            String objectName,

            MultipartFile file,

            boolean overwrite) throws IOException {

        try (
                ObjectStorageClient client = client(bucket);

                InputStream input = file.getInputStream()
        ) {

            var builder = PutObjectRequest.builder()

                    .namespaceName(bucket.getNamespaceName())

                    .bucketName(bucket.getBucketName())

                    .objectName(objectName)

                    .contentLength(file.getSize())

                    .contentType(

                            file.getContentType() == null

                                    ? "application/octet-stream"

                                    : file.getContentType()
                    )

                    .putObjectBody(input);

            if (!overwrite) {

                builder.ifNoneMatch("*");
            }

            client.putObject(builder.build());
        }
    }


    // ==================================================
    // DOWNLOAD OBJECT
    // ==================================================

    public void downloadObject(

            OracleBucketEntity bucket,

            String objectName,

            HttpServletResponse servletResponse
    ) throws IOException {

        try (ObjectStorageClient client = client(bucket)) {

            var response = client.getObject(

                    GetObjectRequest.builder()

                            .namespaceName(bucket.getNamespaceName())

                            .bucketName(bucket.getBucketName())

                            .objectName(objectName)

                            .build()
            );

            String fileName = objectName.substring(
                    objectName.lastIndexOf('/') + 1
            );

            fileName = fileName.replaceAll(
                    "[\\r\\n\\p{Cntrl}]", "_"
            );

            servletResponse.setContentType(
                    "application/octet-stream"
            );

            servletResponse.setHeader(
                    "X-Content-Type-Options", "nosniff"
            );

            servletResponse.setHeader(
                    "Cache-Control", "no-store"
            );

            servletResponse.setHeader(

                    "Content-Disposition",

                    ContentDisposition.attachment()

                            .filename(
                                    fileName,
                                    StandardCharsets.UTF_8
                            )

                            .build()

                            .toString()
            );

            if (response.getContentLength() != null) {

                servletResponse.setContentLengthLong(
                        response.getContentLength()
                );
            }

            try (InputStream input =
                         response.getInputStream()) {

                input.transferTo(
                        servletResponse.getOutputStream()
                );
            }
        }
    }


    // ==================================================
    // OBJECT METADATA
    // ==================================================

    public Map<String, Object> getObjectMetadata(

            OracleBucketEntity bucket,

            String objectName) {

        try (ObjectStorageClient client = client(bucket)) {

            var response = client.headObject(

                    HeadObjectRequest.builder()

                            .namespaceName(bucket.getNamespaceName())

                            .bucketName(bucket.getBucketName())

                            .objectName(objectName)

                            .build()
            );

            Map<String, Object> result =
                    new LinkedHashMap<>();

            result.put("name", objectName);

            result.put("size", response.getContentLength());

            result.put("etag", response.getETag());

            result.put("contentType", response.getContentType());

            result.put("metadata", response.getOpcMeta());

            return result;
        }
    }


    // ==================================================
    // CREATE VIRTUAL FOLDER
    // ==================================================

    public void createFolder(

            OracleBucketEntity bucket,

            String folderName) {

        String objectName = folderName.endsWith("/")

                ? folderName

                : folderName + "/";

        try (ObjectStorageClient client = client(bucket)) {

            client.putObject(

                    PutObjectRequest.builder()

                            .namespaceName(bucket.getNamespaceName())

                            .bucketName(bucket.getBucketName())

                            .objectName(objectName)

                            .contentLength(0L)

                            .ifNoneMatch("*")

                            .putObjectBody(
                                    new ByteArrayInputStream(new byte[0])
                            )

                            .build()
            );
        }
    }


    // ==================================================
    // RENAME OBJECT
    // ==================================================

    public void renameObject(

            OracleBucketEntity bucket,

            String oldName,

            String newName) {

        try (ObjectStorageClient client = client(bucket)) {

            client.renameObject(

                    RenameObjectRequest.builder()

                            .namespaceName(bucket.getNamespaceName())

                            .bucketName(bucket.getBucketName())

                            .renameObjectDetails(

                                    RenameObjectDetails.builder()

                                            .sourceName(oldName)

                                            .newName(newName)

                                            .newObjIfNoneMatchETag("*")

                                            .build()
                            )

                            .build()
            );
        }
    }


    // ==================================================
    // DELETE OBJECT
    // ==================================================

    public void deleteObject(

            OracleBucketEntity bucket,

            String objectName,

            String versionId) {

        try (ObjectStorageClient client = client(bucket)) {

            client.deleteObject(

                    DeleteObjectRequest.builder()

                            .namespaceName(bucket.getNamespaceName())

                            .bucketName(bucket.getBucketName())

                            .objectName(objectName)

                            .versionId(versionId)

                            .build()
            );
        }
    }


    // ==================================================
    // RESTORE ARCHIVED OBJECT
    // ==================================================

    public void restoreObject(

            OracleBucketEntity bucket,

            String objectName,

            int hours) {

        try (ObjectStorageClient client = client(bucket)) {

            client.restoreObjects(

                    RestoreObjectsRequest.builder()

                            .namespaceName(bucket.getNamespaceName())

                            .bucketName(bucket.getBucketName())

                            .restoreObjectsDetails(

                                    RestoreObjectsDetails.builder()

                                            .objectName(objectName)

                                            .hours(hours)

                                            .build()
                            )

                            .build()
            );
        }
    }
}