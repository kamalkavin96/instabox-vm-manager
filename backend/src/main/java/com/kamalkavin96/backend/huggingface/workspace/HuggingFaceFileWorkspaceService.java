package com.kamalkavin96.backend.huggingface.workspace;

import com.kamalkavin96.backend.huggingface.client.HuggingFaceBucketApiClient;
import com.kamalkavin96.backend.huggingface.workspace.HuggingFaceSpaceMountDiscovery.Mount;
import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketFileResponseDto;
import com.kamalkavin96.backend.huggingface.entity.HuggingFaceAccountEntity;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceAccountRepository;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceBucketRepository;
import com.kamalkavin96.backend.huggingface.repository.HuggingFaceSpaceRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import tools.jackson.databind.JsonNode;

import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.Set;

import static com.kamalkavin96.backend.huggingface.workspace.HuggingFaceWorkspaceSdk.error;
import static com.kamalkavin96.backend.huggingface.client.HuggingFaceBucketApiClient.normalizeBucketPath;

@Service
public class HuggingFaceFileWorkspaceService {
    public record Operation(String op,String path,String destination,boolean directory,String content,String version) {}
    public record Selection(String scope,String accountId,String owner,String name,String mount,String bucket,String root) {}
    private record Target(String accountId,String token,String bucket,String root,boolean readOnly) {
        String owner() { return bucket.split("/",2)[0]; }
        String name() { return bucket.split("/",2)[1]; }
        String key(String path, boolean folder) {
            String relative = normalizeBucketPath(path,folder);
            String combined = root.isEmpty() ? relative : relative.isEmpty() ? root : root+"/"+relative;
            return normalizeBucketPath(combined,folder);
        }
    }
    private final HuggingFaceAccountRepository accounts;
    private final HuggingFaceBucketRepository buckets;
    private final HuggingFaceSpaceRepository spaces;
    private final HuggingFaceBucketApiClient bucketApi;
    private final HuggingFaceSpaceMountDiscovery discovery;
    private final HuggingFaceWorkspaceSdk sdk;
    private final HuggingFaceBucketPreviewService previews;
    public HuggingFaceFileWorkspaceService(HuggingFaceAccountRepository accounts, HuggingFaceBucketRepository buckets,
            HuggingFaceSpaceRepository spaces,HuggingFaceBucketApiClient bucketApi,
            HuggingFaceSpaceMountDiscovery discovery,HuggingFaceWorkspaceSdk sdk,HuggingFaceBucketPreviewService previews) {
        this.accounts=accounts; this.buckets=buckets; this.spaces=spaces;
        this.bucketApi=bucketApi; this.discovery=discovery; this.sdk=sdk; this.previews=previews;
    }
    private HuggingFaceAccountEntity account(String id) {
        return accounts.findByAccountId(id).orElseThrow(()->error(404,"Hugging Face account not found"));
    }
    public List<Mount> mounts(String accountId,String owner,String name) {
        return mounts(account(accountId),owner,name);
    }
    private List<Mount> mounts(HuggingFaceAccountEntity a,String owner,String name) {
        spaces.findByAccountIdAndSpaceId(a.getAccountId(),owner+"/"+name)
                .orElseThrow(()->error(404,"Space not found in this account"));
        return discovery.discover(a.getApiKey(),owner,name);
    }
    private Target target(Selection s, boolean write) {
        HuggingFaceAccountEntity a=account(s.accountId());
        if ("bucket".equals(s.scope())) {
            if (a.getName()==null || !a.getName().equalsIgnoreCase(s.owner())) throw error(403,"Bucket does not belong to the registered account");
            String id=s.owner()+"/"+s.name();
            buckets.findByAccountIdAndBucketId(s.accountId(),id)
                    .orElseThrow(()->error(404,"Bucket not found in this account"));
            return new Target(a.getAccountId(),a.getApiKey(),id,"",false);
        }
        if (!"space".equals(s.scope())) throw error(400,"Invalid workspace scope");
        List<Mount> matches=mounts(a,s.owner(),s.name()).stream()
                .filter(m->m.mountPath().equals(s.mount())).toList();
        if (matches.size()!=1 || !matches.getFirst().available()) throw error(409,"Bucket mount is no longer accessible. Refresh mounts.");
        Mount m=matches.getFirst();
        if (!m.bucketId().equals(s.bucket()) || !m.root().equals(s.root()))
            throw error(409,"Bucket mount changed. Refresh mounts.");
        if (write && m.readOnly()) throw error(403,"This Space bucket mount is read-only");
        return new Target(a.getAccountId(),a.getApiKey(),m.bucketId(),m.root(),m.readOnly());
    }
    public List<HuggingFaceBucketFileResponseDto> files(Selection s,String prefix) {
        Target t=target(s,false);
        String remote=t.key(prefix,true);
        var files=bucketApi.getBucketFiles(t.token(),t.owner(),t.name(),remote,false);
        if (t.root().isEmpty()) return files;
        String base=t.root()+"/";
        return files.stream().filter(f->f.path().startsWith(base))
                .map(f->new HuggingFaceBucketFileResponseDto(f.type(),f.path().substring(base.length()),
                        f.size(),f.xetHash(),f.contentType(),f.uploadedAt(),f.mtime(),f.mtimeNanos(),f.mode())).toList();
    }
    public Map<String,String> download(Selection s,String path) {
        Target t=target(s,false);
        return Map.of("url",bucketApi.getBucketFileLink(t.token(),t.owner(),t.name(),t.key(path,false),true));
    }
    public JsonNode operation(Selection s,Operation op) {
        if (op==null || op.op()==null || !Set.of("read","save","create","mkdir","copy","move","delete").contains(op.op()))
            throw error(400,"Unknown bucket operation");
        boolean write=!"read".equals(op.op());
        Target t=target(s,write);
        if (!write) return previews.read(t.token(), t.owner(), t.name(), t.key(normalizeBucketPath(op.path(),false),false));
        Map<String,Object> request=new HashMap<>();
        request.put("bucket",t.bucket()); request.put("op",op.op()); request.put("path",t.key(normalizeBucketPath(op.path(),false),false));
        request.put("directory",op.directory());
        if (Set.of("copy","move").contains(op.op())) request.put("destination",t.key(normalizeBucketPath(op.destination(),false),false));
        if ("save".equals(op.op())) {
            if (op.content()==null || op.version()==null || op.content().getBytes(java.nio.charset.StandardCharsets.UTF_8).length>1024*1024)
                throw error(400,"Save requires a version and at most 1 MiB of UTF-8 text");
            request.put("content",op.content()); request.put("version",op.version());
        }
        return sdk.execute(t.accountId(),t.token(),request,null);
    }
    public JsonNode upload(Selection s,String path,boolean replace,MultipartFile file) {
        Target t=target(s,true);
        return sdk.execute(t.accountId(),t.token(),Map.of("bucket",t.bucket(),"op","upload","path",t.key(normalizeBucketPath(path,false),false),"replace",replace),file);
    }
}
