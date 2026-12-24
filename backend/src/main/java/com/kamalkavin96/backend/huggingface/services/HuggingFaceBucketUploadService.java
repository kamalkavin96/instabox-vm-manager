package com.kamalkavin96.backend.huggingface.services;

import com.kamalkavin96.backend.huggingface.workspace.HuggingFaceWorkspaceSdk;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.util.Map;

/** Compatibility adapter for the original bucket upload endpoint. */
@Service
public class HuggingFaceBucketUploadService {
    private final HuggingFaceWorkspaceSdk sdk;
    public HuggingFaceBucketUploadService(HuggingFaceWorkspaceSdk sdk) { this.sdk = sdk; }

    public void upload(String accountId, String apiKey, String bucketId, String remotePath, MultipartFile file) {
        sdk.execute(accountId,apiKey, Map.of("bucket",bucketId,"op","upload","path",remotePath,"replace",true), file);
    }
}
