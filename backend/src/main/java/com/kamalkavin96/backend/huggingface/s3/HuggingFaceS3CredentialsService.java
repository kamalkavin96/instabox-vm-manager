package com.kamalkavin96.backend.huggingface.s3;

import com.kamalkavin96.backend.huggingface.repository.HuggingFaceAccountRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatusCode;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.util.Base64;

@Service
public class HuggingFaceS3CredentialsService {
    public record Input(String accessKeyId,String secretAccessKey) {
        @Override public String toString(){return "S3 credentials (redacted)";}
    }
    public record Status(boolean configured,boolean encryptionReady,String accessKeyHint,OffsetDateTime updatedAt) {}
    public record Credentials(String accessKeyId,String secretAccessKey) {
        @Override public String toString(){return "S3 credentials (redacted)";}
    }
    private final HuggingFaceS3CredentialsRepository repository;
    private final HuggingFaceAccountRepository accounts;
    private final SecureRandom random=new SecureRandom();
    private final SecretKeySpec encryptionKey;
    public HuggingFaceS3CredentialsService(HuggingFaceS3CredentialsRepository repository,HuggingFaceAccountRepository accounts,
                                         @Value("${huggingface.s3.encryption-key:${HUGGINGFACE_S3_ENCRYPTION_KEY:}}") String configuredKey){
        this.repository=repository;this.accounts=accounts;
        SecretKeySpec key=null;
        try {
            byte[] data=Base64.getDecoder().decode(configuredKey.strip());
            try {if(data.length==32)key=new SecretKeySpec(data,"AES");}
            finally {java.util.Arrays.fill(data,(byte)0);}
        }catch(IllegalArgumentException ignored){/* Disable credential writes until valid key configured. */}
        encryptionKey=key;
    }
    private void account(String id){
        if(!accounts.existsByAccountId(id))throw error(404,"Hugging Face account not found");
    }
    @Transactional(readOnly=true)
    public Status status(String id){
        account(id);
        return repository.findById(id).map(row->new Status(true,encryptionKey!=null,
                "••••"+row.getAccessKeyId().substring(Math.max(0,row.getAccessKeyId().length()-4)),row.getUpdatedAt()))
                .orElseGet(()->new Status(false,encryptionKey!=null,null,null));
    }
    @Transactional
    public Status save(String id,Input input){
        account(id); requireKey();
        if(input==null||input.accessKeyId()==null||!input.accessKeyId().strip().matches("HFAK[A-Za-z0-9_-]{4,200}")
                ||input.secretAccessKey()==null||!input.secretAccessKey().strip().matches("[!-~]{8,512}"))
            throw error(400,"Enter the Hugging Face S3 access key (HFAK...) and secret key");
        var row=repository.findById(id).orElseGet(HuggingFaceS3CredentialsEntity::new);
        row.setAccountId(id);row.setAccessKeyId(input.accessKeyId().strip());
        row.setEncryptedSecret(encrypt(id,row.getAccessKeyId(),input.secretAccessKey().strip()));
        row.setUpdatedAt(OffsetDateTime.now());repository.save(row);
        return status(id);
    }
    @Transactional
    public void remove(String id){account(id);repository.deleteById(id);}
    @Transactional(readOnly=true)
    public Credentials require(String id){
        requireKey();
        var row=repository.findById(id).orElseThrow(()->error(428,"Configure S3 credentials for this Hugging Face account before creating or updating files (S3 settings)."));
        return new Credentials(row.getAccessKeyId(),decrypt(id,row.getAccessKeyId(),row.getEncryptedSecret()));
    }
    private void requireKey(){
        if(encryptionKey==null)throw error(503,"Set HUGGINGFACE_S3_ENCRYPTION_KEY to a persistent Base64-encoded 32-byte key in the backend environment, then restart Spring Boot.");
    }
    private byte[] aad(String id,String accessKey){return (id+"\n"+accessKey).getBytes(StandardCharsets.UTF_8);}
    private String encrypt(String id,String accessKey,String value){
        try{
            byte[] iv=new byte[12];random.nextBytes(iv);
            Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE,encryptionKey,new GCMParameterSpec(128,iv));
            cipher.updateAAD(aad(id,accessKey));
            byte[] encrypted=cipher.doFinal(value.getBytes(StandardCharsets.UTF_8));
            return "v1:"+Base64.getEncoder().encodeToString(ByteBuffer.allocate(iv.length+encrypted.length).put(iv).put(encrypted).array());
        }catch(Exception ex){throw error(500,"Unable to encrypt Hugging Face S3 credentials");}
    }
    private String decrypt(String id,String accessKey,String value){
        try{
            if(!value.startsWith("v1:"))throw new IllegalArgumentException();
            byte[] data=Base64.getDecoder().decode(value.substring(3));
            ByteBuffer buffer=ByteBuffer.wrap(data);byte[] iv=new byte[12];buffer.get(iv);
            byte[] encrypted=new byte[buffer.remaining()];buffer.get(encrypted);
            Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE,encryptionKey,new GCMParameterSpec(128,iv));
            cipher.updateAAD(aad(id,accessKey));
            return new String(cipher.doFinal(encrypted),StandardCharsets.UTF_8);
        }catch(Exception ex){throw error(503,"Unable to decrypt S3 credentials. Check the backend encryption key or reconfigure the credentials.");}
    }
    static ResponseStatusException error(int code,String message){return new ResponseStatusException(HttpStatusCode.valueOf(code),message);}
}
