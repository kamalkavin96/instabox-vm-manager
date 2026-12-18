package com.kamalkavin96.backend.huggingface.services;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;

/**
 * Optional Python SDK bridge: native Xet upload + commit via batch_bucket_files.
 * No shell, no bearer on the command line, no user-provided local filenames.
 */
@Service
public class HuggingFaceBucketUploadService {
    private static final long MAX_BYTES = 64L * 1024 * 1024;
    private static final Semaphore SLOTS = new Semaphore(2);
    private static final String SCRIPT = """
            import os, sys
            try:
                from huggingface_hub import HfApi
                import hf_xet
                if not hasattr(HfApi, "batch_bucket_files"):
                    sys.exit(3)
            except ImportError:
                sys.exit(3)
            try:
                api = HfApi(endpoint="https://huggingface.co", token=os.environ["HF_TOKEN"])
                api.batch_bucket_files(sys.argv[2], add=[(sys.argv[1], sys.argv[3])])
            except Exception as e:
                status = getattr(getattr(e, "response", None), "status_code", None)
                sys.exit(4 if status in (401, 403) else 5 if status == 429 else 6)
            """;

    @Value("${huggingface.bucket.python-command:python3}")
    private String pythonCommand;

    public void upload(String apiKey, String bucketId, String remotePath, MultipartFile file) {
        if (file.getSize() > MAX_BYTES) {
            throw new ResponseStatusException(org.springframework.http.HttpStatusCode.valueOf(413), "Maximum upload size is 64 MiB");
        }
        if (!SLOTS.tryAcquire()) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Other bucket uploads are running; retry shortly");
        }

        Path temp = null;
        Process process = null;
        try {
            String filename = remotePath.substring(remotePath.lastIndexOf('/') + 1);
            int dot = filename.lastIndexOf('.');
            String suffix = dot >= 0 ? filename.substring(dot) : ".bin";
            if (!suffix.matches("\\.[A-Za-z0-9]{1,16}")) suffix = ".bin";
            temp = Files.createTempFile("hf-bucket-upload-", suffix);
            // Retain the restrictive permissions of createTempFile.
            try (InputStream input = file.getInputStream(); OutputStream output = Files.newOutputStream(temp)) {
                input.transferTo(output);
            }
            if (Files.size(temp) > MAX_BYTES) {
                throw new ResponseStatusException(org.springframework.http.HttpStatusCode.valueOf(413), "Maximum upload size is 64 MiB");
            }
            ProcessBuilder builder = new ProcessBuilder(pythonCommand, "-I", "-c", SCRIPT,
                    temp.toAbsolutePath().toString(), bucketId, remotePath);
            // Isolate SDK settings; credentials are passed only via the child environment.
            builder.environment().keySet().removeIf(key -> key.startsWith("HF_") || key.startsWith("HUGGINGFACE_"));
            builder.environment().put("HF_TOKEN", apiKey);
            builder.environment().put("HF_HUB_DISABLE_TELEMETRY", "1");
            builder.environment().put("HF_HUB_DISABLE_PROGRESS_BARS", "1");
            builder.redirectOutput(ProcessBuilder.Redirect.DISCARD);
            builder.redirectError(ProcessBuilder.Redirect.DISCARD);
            try {
                process = builder.start();
            } catch (IOException unavailable) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "Bucket upload requires Python with huggingface_hub and hf_xet on the backend host");
            }
            if (!process.waitFor(180, TimeUnit.SECONDS)) {
                throw new ResponseStatusException(HttpStatus.GATEWAY_TIMEOUT,
                        "Upload timed out; check the folder before retrying");
            }
            switch (process.exitValue()) {
                case 0 -> { return; }
                case 3 -> throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "Install or upgrade huggingface_hub and hf_xet in the configured Python environment");
                case 4 -> throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "The registered Hugging Face token does not have bucket write access");
                case 5 -> throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                        "Hugging Face rate limited the upload; retry later");
                default -> throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Hugging Face rejected the upload; verify the file path, bucket and write token");
            }
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Upload interrupted");
        } catch (IOException io) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Unable to stage the upload on the backend host");
        } finally {
            if (process != null && process.isAlive()) {
                process.destroyForcibly();
                try { process.waitFor(5, TimeUnit.SECONDS); }
                catch (InterruptedException interrupted) { Thread.currentThread().interrupt(); }
            }
            if (temp != null) {
                try { Files.deleteIfExists(temp); }
                catch (IOException ignored) { temp.toFile().deleteOnExit(); }
            }
            SLOTS.release();
        }
    }
}
