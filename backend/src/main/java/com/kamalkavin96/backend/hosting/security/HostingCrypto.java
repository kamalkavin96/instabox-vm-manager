package com.kamalkavin96.backend.hosting.security;

import com.kamalkavin96.backend.hosting.api.HostingProblem;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;

@Component
public class HostingCrypto {
    private final String key;
    private final SecureRandom random=new SecureRandom();
    public HostingCrypto(@Value("${hosting.koyeb.encryption-key:}") String key){this.key=key;}
    private SecretKeySpec secret(){
        try{byte[] data=Base64.getDecoder().decode(key.trim());if(data.length!=32)throw new IllegalArgumentException();return new SecretKeySpec(data,"AES");}
        catch(Exception e){throw new HostingProblem(503,"Set HOSTING_KOYEB_ENCRYPTION_KEY to a Base64 32-byte key.");}
    }
    public String encrypt(String token,String context){
        var secret=secret();
        try{byte[] iv=new byte[12];random.nextBytes(iv);var c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,secret,new GCMParameterSpec(128,iv));c.updateAAD(context.getBytes(StandardCharsets.UTF_8));byte[] data=c.doFinal(token.getBytes(StandardCharsets.UTF_8));return Base64.getEncoder().encodeToString(ByteBuffer.allocate(iv.length+data.length).put(iv).put(data).array());}
        catch(Exception e){throw new HostingProblem(500,"Unable to encrypt Koyeb credentials.");}
    }
    public String decrypt(String encrypted,String context){
        var secret=secret();
        try{var b=ByteBuffer.wrap(Base64.getDecoder().decode(encrypted));byte[] iv=new byte[12];b.get(iv);byte[] data=new byte[b.remaining()];b.get(data);var c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.DECRYPT_MODE,secret,new GCMParameterSpec(128,iv));c.updateAAD(context.getBytes(StandardCharsets.UTF_8));return new String(c.doFinal(data),StandardCharsets.UTF_8);}
        catch(Exception e){throw new HostingProblem(503,"Unable to decrypt saved Koyeb credentials.");}
    }
}
