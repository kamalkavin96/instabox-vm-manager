package com.kamalkavin96.backend.huggingface.workspace;

import com.kamalkavin96.backend.huggingface.client.HuggingFaceBucketApiClient;
import com.kamalkavin96.backend.huggingface.dto.response.bucket.HuggingFaceBucketFileResponseDto;
import com.kamalkavin96.backend.huggingface.exception.HuggingFaceApiException;
import com.kamalkavin96.backend.huggingface.s3.HuggingFaceS3CredentialsService;
import com.kamalkavin96.backend.huggingface.s3.HuggingFaceS3RestClient;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatusCode;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.Semaphore;
import java.util.concurrent.locks.ReentrantLock;
import static com.kamalkavin96.backend.huggingface.client.HuggingFaceBucketApiClient.normalizeBucketPath;

/** Java REST operations. Historical class name retained for compatibility; no Python or child processes. */
@Service
public class HuggingFaceWorkspaceSdk {
    private final HuggingFaceBucketApiClient api;
    private final HuggingFaceS3RestClient s3;
    private final HuggingFaceS3CredentialsService credentials;
    private final ObjectMapper mapper;
    private final HuggingFaceBucketPreviewService previews;
    private final Semaphore slots=new Semaphore(4);
    private final ReentrantLock[] locks=new ReentrantLock[64];
    public HuggingFaceWorkspaceSdk(HuggingFaceBucketApiClient api,HuggingFaceS3RestClient s3,
                                  HuggingFaceS3CredentialsService credentials,ObjectMapper mapper,HuggingFaceBucketPreviewService previews){
        this.api=api;this.s3=s3;this.credentials=credentials;this.mapper=mapper;this.previews=previews;
        for(int i=0;i<locks.length;i++)locks[i]=new ReentrantLock();
    }
    private record Bucket(String token,String owner,String name){
        String id(){return owner+"/"+name;}
    }
    public JsonNode execute(String accountId,String token,Map<String,Object> request,MultipartFile upload){
        String[] parts=String.valueOf(request.get("bucket")).split("/",-1);
        if(parts.length!=2||parts[0].isBlank()||parts[1].isBlank())throw error(400,"Invalid bucket identifier");
        Bucket b=new Bucket(token,parts[0],parts[1]);
        String op=String.valueOf(request.get("op")),path=normalizeBucketPath((String)request.get("path"),false);
        if(!slots.tryAcquire())throw error(429,"Other file operations are running; retry shortly");
        ReentrantLock lock=locks[Math.floorMod(b.id().toLowerCase(Locale.ROOT).hashCode(),locks.length)];
        if(!lock.tryLock()){slots.release();throw error(429,"Another bucket modification is running. Retry shortly.");}
        try{
            return mapper.valueToTree(switch(op){
                case "create","mkdir" -> create(accountId,b,path,op.equals("mkdir"));
                case "save" -> save(accountId,b,path,(String)request.get("content"),(String)request.get("version"));
                case "upload" -> upload(accountId,b,path,upload,Boolean.TRUE.equals(request.get("replace")));
                case "copy","move","delete" -> batch(b,path,op,
                        (String)request.get("destination"),Boolean.TRUE.equals(request.get("directory")));
                default -> throw error(400,"Unknown bucket operation");
            });
        }finally{lock.unlock();slots.release();}
    }
    private Map<String,HuggingFaceBucketFileResponseDto> infos(Bucket b,List<String> keys){
        return api.getBucketFileInfos(b.token(),b.owner(),b.name(),keys);
    }
    private HuggingFaceBucketFileResponseDto one(Bucket b,String path){return api.getBucketFileInfo(b.token(),b.owner(),b.name(),path);}
    private List<HuggingFaceBucketFileResponseDto> tree(Bucket b,String path){
        List<HuggingFaceBucketFileResponseDto> files;
        try{
            files=api.getBucketFiles(b.token(),b.owner(),b.name(),path,true,1000).stream()
                    .filter(f->"file".equalsIgnoreCase(f.type())).toList();
        }catch(HuggingFaceApiException ex){
            if(ex.getStatusCode()==404)return List.of();
            throw ex;
        }
        if(files.size()>1000)throw error(413,"Folder operations are limited to 1000 files");
        if(files.stream().anyMatch(f->!f.path().startsWith(path+"/")))throw error(502,"Unexpected bucket tree response");
        return files;
    }
    private void noCollision(Bucket b,List<String> keys){if(!infos(b,keys).isEmpty())throw error(409,"Destination already exists");}
    private void noFolder(Bucket b,String path){if(!tree(b,path).isEmpty())throw error(409,"Destination folder already exists");}
    private Map<String,Object> create(String accountId,Bucket b,String path,boolean directory){
        var key=credentials.require(accountId);
        noCollision(b,List.of(path));noFolder(b,path);
        String dest=directory?normalizeBucketPath(path+"/.keep",false):path;
        s3.put(key,b.owner(),b.name(),dest,new byte[0],"application/octet-stream",false,null);
        return Map.of("created",true);
    }
    private Map<String,Object> save(String accountId,Bucket b,String path,String content,String version){
        if(content==null||version==null||content.getBytes(StandardCharsets.UTF_8).length>1024*1024)
            throw error(400,"Save requires a version and at most 1 MiB of UTF-8 text");
        var key=credentials.require(accountId);
        // Capture the S3 version first, then check the Hub preview version. Conditional PUT
        // protects the S3 object against changes between HEAD and the write.
        String etag=s3.etag(key,b.owner(),b.name(),path);
        var old=one(b,path);
        if(old.mode()!=null&&(old.mode()&0170000)==0120000)throw error(415,"Symbolic link editing is not supported");
        if(!version.equals(HuggingFaceBucketPreviewService.version(old)))throw error(409,"File changed remotely. Reload before saving.");
        String mime=old.contentType()==null||old.contentType().isBlank()?"text/plain; charset=utf-8":old.contentType();
        s3.put(key,b.owner(),b.name(),path,content.getBytes(StandardCharsets.UTF_8),mime,true,etag);
        // Read back the text using the current Hub metadata to avoid returning a stale version.
        // A failed verification never retries PUT (the data may already be saved).
        try{
            JsonNode updated=previews.read(b.token(),b.owner(),b.name(),path);
            if("text".equals(updated.path("kind").asText(""))&&content.equals(updated.path("content").asText(null)))
                return Map.of("version",updated.path("version").asText());
        }catch(RuntimeException ignored){/* Report ambiguous write result without issuing another mutation. */}
        throw error(409,"S3 accepted the save, but the new contents could not be verified. Reload the file before retrying.");
    }
    private Map<String,Object> upload(String accountId,Bucket b,String path,MultipartFile file,boolean replace){
        var key=credentials.require(accountId);
        noFolder(b,path);
        s3.upload(key,b.owner(),b.name(),path,file,replace);
        return Map.of("uploaded",true);
    }
    private Map<String,Object> batch(Bucket b,String path,String op,String destination,boolean directory){
        List<HuggingFaceBucketFileResponseDto> files=directory?tree(b,path):List.of(one(b,path));
        if(files.isEmpty())throw error(404,"Folder no longer exists");
        if(op.equals("delete")){
            delete(b,files);return Map.of("count",files.size());
        }
        String dest=normalizeBucketPath(destination,false);
        if(dest.equals(path)||directory&&dest.startsWith(path+"/"))throw error(400,"Choose a destination outside the source folder");
        if(directory){noCollision(b,List.of(dest));noFolder(b,dest);}else noFolder(b,dest);
        Map<String,HuggingFaceBucketFileResponseDto> mapping=new LinkedHashMap<>();
        for(var f:files){
            if(f.xetHash()==null||f.xetHash().isBlank())throw error(409,"Source file has no Xet hash");
            mapping.put(normalizeBucketPath(dest+f.path().substring(path.length()),false),f);
        }
        noCollision(b,new ArrayList<>(mapping.keySet()));
        List<Map<String,Object>> copies=new ArrayList<>();
        for(var entry:mapping.entrySet()){
            copies.add(Map.of("type","copyFile","path",entry.getKey(),"xetHash",entry.getValue().xetHash(),
                    "mtime",System.currentTimeMillis(),"sourceRepoType","bucket","sourceRepoId",b.id()));
        }
        api.batchBucketFiles(b.token(),b.owner(),b.name(),copies);
        var actual=infos(b,new ArrayList<>(mapping.keySet()));
        if(mapping.entrySet().stream().anyMatch(e->!sameContent(e.getValue(),actual.get(e.getKey()))))
            throw error(409,"Copy could not be verified. Source retained; refresh destination.");
        if(op.equals("move")){
            var current=infos(b,files.stream().map(HuggingFaceBucketFileResponseDto::path).toList());
            if(files.stream().anyMatch(f->!sameVersion(f,current.get(f.path()))))
                throw error(409,"Source changed while copying; source retained. Inspect both locations.");
            delete(b,files);
        }
        return Map.of("count",files.size());
    }
    private void delete(Bucket b,List<HuggingFaceBucketFileResponseDto> files){
        List<Map<String,Object>> operations=new ArrayList<>();
        for(var f:files)operations.add(Map.of("type","deleteFile","path",f.path()));
        api.batchBucketFiles(b.token(),b.owner(),b.name(),operations);
    }
    private static boolean sameContent(HuggingFaceBucketFileResponseDto a,HuggingFaceBucketFileResponseDto b){
        return b!=null&&Objects.equals(a.xetHash(),b.xetHash())&&Objects.equals(a.size(),b.size());
    }
    private static boolean sameVersion(HuggingFaceBucketFileResponseDto a,HuggingFaceBucketFileResponseDto b){
        return sameContent(a,b)&&Objects.equals(a.mode(),b.mode())&&Objects.equals(a.mtime(),b.mtime())&&Objects.equals(a.mtimeNanos(),b.mtimeNanos());
    }
    static ResponseStatusException error(int code,String message){return new ResponseStatusException(HttpStatusCode.valueOf(code),message);}
}
