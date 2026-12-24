package com.kamalkavin96.backend.huggingface.workspace;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.Map;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;

@Component
public class HuggingFaceWorkspaceSdk {
    private static final long MAX_UPLOAD = 64L * 1024 * 1024;
    private final Semaphore slots = new Semaphore(3);
    private final ObjectMapper mapper;
    @Value("${huggingface.bucket.python-command:python3}")
    private String python;
    public HuggingFaceWorkspaceSdk(ObjectMapper mapper) { this.mapper = mapper; }
    private static final String SCRIPT = """
        import os, sys, json, base64, stat
        from pathlib import Path
        
        class Failure(Exception):
            def __init__(self, status, message):
                self.status, self.message = status, message
        
        def fail(status, message):
            raise Failure(status, message)
        
        def key(s):
            if not isinstance(s, str) or not s or len(s.encode("utf-8")) > 4096 or any(ord(c)<32 or 127<=ord(c)<=159 for c in s) or any(p in ("", ".", "..") for p in s.split("/")):
                fail(400, "Invalid bucket object key")
            return s
        
        def run(api, req, work):
            bucket = req["bucket"]
            op = req["op"]
            path = key(req["path"])
            def infos(paths):
                return {f.path: f for f in api.get_bucket_paths_info(bucket, paths)}
            def one(p):
                f = infos([p]).get(p)
                if f is None: fail(404, "File no longer exists")
                return f
            def version(f):
                return [f.xet_hash, f.size, str(getattr(f, "mtime", None)), getattr(f, "mode", None)]
            def equal(f,g):
                return version(f)==version(g)
            def tree(p):
                out = []
                for f in api.list_bucket_tree(bucket, prefix=p+"/", recursive=True):
                    if getattr(f,"type",None) != "file": continue
                    if not f.path.startswith(p+"/"): fail(502,"Unexpected tree response")
                    key(f.path)
                    out.append(f)
                    if len(out)>1000: fail(413,"Folder operation limited to 1000 files")
                return out
            def no_collision(paths):
                if infos(paths): fail(409,"Destination already exists")
            def read_local(f, limit):
                if stat.S_ISLNK(getattr(f,"mode",None) or 0): fail(415,"Symbolic link preview is not supported")
                if f.size is None or f.size > limit: fail(413,"File is too large for inline preview; use Download")
                local=work/"preview"
                api.download_bucket_files(bucket, [(f,local)], raise_on_missing_files=True)
                if local.is_symlink(): fail(415,"Symbolic link preview is not supported")
                if local.stat().st_size > limit: fail(413,"File exceeds preview limit")
                return local.read_bytes()
            if op=="read":
                f=one(path)
                data=read_local(f, 8*1024*1024)
                result={"version":json.dumps(version(f), separators=(",",":")), "size":f.size, "mode":getattr(f,"mode",None)}
                mime=None
                if data.startswith(bytes([137,80,78,71,13,10,26,10])): mime="image/png"
                elif data.startswith(bytes([255,216,255])): mime="image/jpeg"
                elif data[:6] in (b"GIF87a",b"GIF89a"): mime="image/gif"
                elif data[:4]==b"RIFF" and data[8:12]==b"WEBP": mime="image/webp"
                if mime: return dict(result,kind="image",mime=mime,content=base64.b64encode(data).decode("ascii"))
                if len(data)>1024*1024: return dict(result,kind="binary")
                try:
                    content=data.decode("utf-8")
                    if any(ord(c)<32 and ord(c) not in (9,10,12,13) for c in content): return dict(result,kind="binary")
                    return dict(result,kind="text",content=content)
                except UnicodeDecodeError:
                    return dict(result,kind="binary")
            if op=="save":
                f=one(path)
                if stat.S_ISLNK(getattr(f,"mode",None) or 0): fail(415,"Symbolic link editing is not supported")
                if req.get("version") != json.dumps(version(f), separators=(",",":")):
                    fail(409,"File changed remotely. Reload before saving.")
                data=req["content"].encode("utf-8")
                if len(data)>1024*1024: fail(413,"Text editor limit is 1 MiB")
                local=work/"edit"
                local.write_bytes(data)
                mode=getattr(f,"mode",None)
                if isinstance(mode,int): local.chmod(mode & 0o777)
                api.batch_bucket_files(bucket, add=[(local,path)])
                return {"version":json.dumps(version(one(path)), separators=(",",":"))}
            if op=="upload":
                if not req.get("replace"): no_collision([path])
                api.batch_bucket_files(bucket, add=[(work/"upload",path)])
                return {}
            if op in ("create","mkdir"):
                if op=="mkdir":
                    if tree(path): fail(409,"Folder already exists")
                    path=key(path+"/.keep")
                no_collision([path])
                api.batch_bucket_files(bucket,add=[(b"",path)])
                return {}
            if op not in ("copy","move","delete"): fail(400,"Unknown operation")
            files=tree(path) if req.get("directory") else [one(path)]
            if not files: fail(404,"Folder does not exist")
            if op=="delete":
                api.batch_bucket_files(bucket,delete=[f.path for f in files])
                return {"count":len(files)}
            dest=key(req.get("destination"))
            if dest==path or (req.get("directory") and dest.startswith(path+"/")):
                fail(400,"Choose a different destination outside the source folder")
            mapping={dest+f.path[len(path):]:f for f in files}
            if req.get("directory") and tree(dest): fail(409,"Destination folder already exists")
            no_collision(list(mapping))
            if any(not f.xet_hash for f in files): fail(409,"Missing source hash")
            api.batch_bucket_files(bucket,copy=[("bucket",bucket,f.xet_hash,d) for d,f in mapping.items()])
            actual=infos(list(mapping))
            if any(d not in actual or actual[d].xet_hash!=f.xet_hash for d,f in mapping.items()):
                fail(409,"Copy could not be verified; source retained. Refresh to inspect destination.")
            if op=="move":
                current=infos([f.path for f in files])
                if any(f.path not in current or not equal(f,current[f.path]) for f in files):
                    fail(409,"Source changed during copy; source retained. Inspect both paths.")
                api.batch_bucket_files(bucket,delete=[f.path for f in files])
            return {"count":len(files)}
        
        def main():
            work=Path(sys.argv[1])
            try:
                from huggingface_hub import HfApi
                import hf_xet
                if not all(hasattr(HfApi,n) for n in ("batch_bucket_files","get_bucket_paths_info","download_bucket_files","list_bucket_tree")):
                    raise ImportError()
                req=json.loads((work/"request").read_text(encoding="utf-8"))
                api=HfApi(endpoint="https://huggingface.co", token=os.environ["HF_TOKEN"])
                result={"status":200,"result":run(api,req,work)}
            except Failure as e:
                result={"status":e.status,"message":e.message}
            except ImportError:
                result={"status":503,"message":"Install or upgrade huggingface_hub and hf_xet in the backend Python environment"}
            except Exception as e:
                status=getattr(getattr(e,"response",None),"status_code",None)
                status=status if status in (400,401,403,404,409,413,429,507) else 502
                if status in (401,403): message="Hugging Face token lacks bucket access"
                elif status==429: message="Hugging Face rate limit; retry later"
                elif status==404: message="Bucket or file not found"
                else: message="Bucket operation failed. A batch may have partially completed; refresh before retrying."
                result={"status":status,"message":message}
            (work/"result").write_text(json.dumps(result,ensure_ascii=True),encoding="utf-8")
        
        if __name__=="__main__":
            main()
        """;

    public JsonNode execute(String token, Map<String,Object> request, MultipartFile upload) {
        if (upload != null && upload.getSize() > MAX_UPLOAD)
            throw error(413,"Maximum upload size: 64 MiB");
        if (!slots.tryAcquire()) throw error(429,"Other bucket operations are running; retry shortly");
        Path dir = null;
        Process process = null;
        try {
            dir = Files.createTempDirectory("hf-workspace-");
            Files.write(dir.resolve("request"), mapper.writeValueAsBytes(request));
            if (upload != null) {
                try (var in = upload.getInputStream(); var out = Files.newOutputStream(dir.resolve("upload"))) {
                    byte[] buffer = new byte[65536];
                    long total = 0;
                    for (int n; (n = in.read(buffer)) != -1;) {
                        total += n;
                        if (total > MAX_UPLOAD) throw error(413,"Maximum upload size: 64 MiB");
                        out.write(buffer, 0, n);
                    }
                }
            }
            var builder = new ProcessBuilder(python, "-I", "-c", SCRIPT, dir.toAbsolutePath().toString());
            builder.environment().keySet().removeIf(k -> k.startsWith("HF_") || k.startsWith("HUGGINGFACE_"));
            builder.environment().put("HF_TOKEN",token);
            builder.environment().put("HF_HOME",dir.resolve("cache").toString());
            builder.environment().put("HF_HUB_DISABLE_TELEMETRY","1");
            builder.environment().put("HF_HUB_DISABLE_PROGRESS_BARS","1");
            builder.redirectOutput(ProcessBuilder.Redirect.DISCARD);
            builder.redirectError(ProcessBuilder.Redirect.DISCARD);
            try { process = builder.start(); }
            catch (IOException e) { throw error(503,"Configured backend Python executable is unavailable"); }
            if (!process.waitFor(180,TimeUnit.SECONDS)) throw error(504,"Bucket operation timed out; refresh before retrying");
            var result = dir.resolve("result");
            if (process.exitValue()!=0 || !Files.isRegularFile(result) || Files.size(result)>16L*1024*1024)
                throw error(502,"Bucket SDK returned no valid result");
            JsonNode json = mapper.readTree(Files.readAllBytes(result));
            int status = json.path("status").asInt(502);
            if (status != 200) throw error(status >= 400 && status <= 599 ? status : 502,
                    json.path("message").asText("Bucket operation failed"));
            return json.path("result");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw error(503,"Bucket operation interrupted; refresh before retrying");
        } catch (IOException e) {
            throw error(500,"Unable to stage bucket operation");
        } finally {
            if (process != null && process.isAlive()) {
                process.destroyForcibly();
                try { process.waitFor(5,TimeUnit.SECONDS); }
                catch (InterruptedException e) { Thread.currentThread().interrupt(); }
            }
            if (dir != null) try (var paths=Files.walk(dir)) {
                for (Path p : paths.sorted(Comparator.reverseOrder()).toList()) Files.deleteIfExists(p);
            } catch (IOException ignored) { /* Temp directory is private. */ }
            slots.release();
        }
    }

    static ResponseStatusException error(int status,String message) {
        return new ResponseStatusException(HttpStatusCode.valueOf(status),message);
    }
}
