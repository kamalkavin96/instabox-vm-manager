package com.kamalkavin96.backend.huggingface.s3;

import com.kamalkavin96.backend.huggingface.s3.HuggingFaceS3CredentialsService.Credentials;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Map;
import java.util.HashMap;
import static com.kamalkavin96.backend.huggingface.s3.HuggingFaceS3CredentialsService.error;
import static com.kamalkavin96.backend.huggingface.s3.HuggingFaceS3Signer.encode;
import static com.kamalkavin96.backend.huggingface.s3.HuggingFaceS3Signer.sha256;

@Component
public class HuggingFaceS3RestClient {
    private static final long MAX_UPLOAD=64L*1024*1024;
    private static final String EMPTY_HASH=sha256(new byte[0]);
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(15))
            .followRedirects(HttpClient.Redirect.NEVER).build();

    private URI uri(String owner,String bucket,String path){
        if(owner==null||!owner.matches("[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?"))
            throw error(400,"Invalid S3 namespace");
        if(bucket!=null&&!bucket.matches("[A-Za-z0-9][A-Za-z0-9_.-]{0,254}"))throw error(400,"Invalid bucket name");
        return URI.create("https://"+owner.toLowerCase(Locale.ROOT)+".s3.hf.co/"+(bucket==null?"":encode(bucket,false))
                +(path==null?"":"/"+encode(path,true)));
    }
    public void test(Credentials credentials,String owner){
        request(credentials,"GET",uri(owner,null,null),EMPTY_HASH,Map.of(),HttpRequest.BodyPublishers.noBody());
    }
    public String etag(Credentials credentials,String owner,String bucket,String path){
        var result=request(credentials,"HEAD",uri(owner,bucket,path),EMPTY_HASH,Map.of(),HttpRequest.BodyPublishers.noBody());
        String etag=result.headers().firstValue("etag").orElse("");
        if(etag.isBlank()||etag.length()>256||etag.chars().anyMatch(Character::isISOControl))
            throw error(502,"S3 gateway did not return an object ETag; cannot safely overwrite");
        return etag;
    }
    public void put(Credentials credentials,String owner,String bucket,String path,byte[] data,String contentType,
                    boolean replace,String match){
        sendPut(credentials,owner,bucket,path,sha256(data),HttpRequest.BodyPublishers.ofByteArray(data),contentType,replace,match);
    }
    public void upload(Credentials credentials,String owner,String bucket,String path,MultipartFile file,boolean replace){
        if(file==null||file.getSize()>MAX_UPLOAD)throw error(413,"Maximum upload size is 64 MiB");
        Path temp=null;
        try {
            temp=Files.createTempFile("hf-s3-", ".upload");
            MessageDigest digest=MessageDigest.getInstance("SHA-256");
            try(InputStream in=file.getInputStream();var out=Files.newOutputStream(temp)){
                byte[] buffer=new byte[65536];long total=0;
                for(int n;(n=in.read(buffer))!=-1;){
                    total+=n;if(total>MAX_UPLOAD)throw error(413,"Maximum upload size is 64 MiB");
                    digest.update(buffer,0,n);out.write(buffer,0,n);
                }
            }
            sendPut(credentials,owner,bucket,path,HexFormat.of().formatHex(digest.digest()),
                    HttpRequest.BodyPublishers.ofFile(temp),file.getContentType(),replace,null);
        }catch(IOException|java.security.GeneralSecurityException ex){throw error(500,"Unable to stage file upload");}
        finally{if(temp!=null)try{Files.deleteIfExists(temp);}catch(IOException ignored){}}
    }
    private void sendPut(Credentials credentials,String owner,String bucket,String path,String hash,HttpRequest.BodyPublisher body,
                         String contentType,boolean replace,String match){
        var headers=new HashMap<String,String>();
        headers.put("content-type",contentType!=null&&contentType.length()<200&&contentType.matches("[ -~]+")?contentType:"application/octet-stream");
        if(!replace)headers.put("if-none-match","*");
        if(match!=null)headers.put("if-match",match);
        request(credentials,"PUT",uri(owner,bucket,path),hash,headers,body);
    }
    private HttpResponse<Void> request(Credentials credentials,String method,URI uri,String hash,Map<String,String> headers,HttpRequest.BodyPublisher body){
        try {
            var builder=HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(120)).method(method,body);
            HuggingFaceS3Signer.sign(method,uri,hash,headers,credentials.accessKeyId(),credentials.secretAccessKey(),Instant.now()).forEach(builder::header);
            var response=http.send(builder.build(),HttpResponse.BodyHandlers.discarding());
            int status=response.statusCode();
            if(status>=200&&status<300)return response;
            if(status==401||status==403)throw error(403,"Hugging Face S3 credentials are invalid or lack permission for this bucket");
            if(status==404)throw error(404,"Bucket or object not found");
            if(status==412||status==409)throw error(409,"Destination exists or file changed remotely; refresh before retrying");
            if(status==429)throw error(429,"Hugging Face S3 rate limit; retry later");
            if(status==413)throw error(413,"S3 gateway rejected the file size");
            throw error(502,"Hugging Face S3 gateway returned HTTP "+status);
        }catch(java.net.http.HttpTimeoutException ex){throw error(504,"S3 request timed out; refresh before retrying");}
        catch(InterruptedException ex){Thread.currentThread().interrupt();throw error(503,"S3 request interrupted; refresh before retrying");}
        catch(IOException ex){throw error(502,"Unable to reach Hugging Face S3 gateway; refresh before retrying");}
    }
}
