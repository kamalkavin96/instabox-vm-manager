package com.kamalkavin96.backend.render.security;
import com.kamalkavin96.backend.render.config.RenderSettings;
import com.kamalkavin96.backend.render.api.RenderProblem;
import java.util.Base64;
import java.security.SecureRandom;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import javax.crypto.Cipher;
import javax.crypto.spec.*;
import org.springframework.stereotype.Component;
@Component
public class RenderCrypto {
    private final RenderSettings settings;
    private final SecureRandom random=new SecureRandom();
    public RenderCrypto(RenderSettings settings){this.settings=settings;}
    private SecretKeySpec key() {
        try { byte[] k=Base64.getDecoder().decode(settings.encryptionKey.trim());
            if(k.length!=32)throw new IllegalArgumentException();
            return new SecretKeySpec(k,"AES");
        }catch(Exception e){throw new RenderProblem(503,"Configure RENDER_ENCRYPTION_KEY as a Base64 encoded 32-byte key");}
    }
    public String encrypt(String value,String context){
        var key=key();
        try{
            byte[] iv=new byte[12];random.nextBytes(iv);
            Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
            c.init(Cipher.ENCRYPT_MODE,key,new GCMParameterSpec(128,iv));
            c.updateAAD(context.getBytes(StandardCharsets.UTF_8));
            byte[] out=c.doFinal(value.getBytes(StandardCharsets.UTF_8));
            return Base64.getEncoder().encodeToString(ByteBuffer.allocate(12+out.length).put(iv).put(out).array());
        }catch(Exception e){throw new RenderProblem(500,"Credential encryption failed");}
    }
    public String decrypt(String value,String context){
        var key=key();
        try{
            ByteBuffer b=ByteBuffer.wrap(Base64.getDecoder().decode(value));byte[] iv=new byte[12];b.get(iv);
            byte[] data=new byte[b.remaining()];b.get(data);
            Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.DECRYPT_MODE,key,new GCMParameterSpec(128,iv));
            c.updateAAD(context.getBytes(StandardCharsets.UTF_8));
            return new String(c.doFinal(data),StandardCharsets.UTF_8);
        }catch(Exception e){throw new RenderProblem(503,"Saved Render credential cannot be decrypted; check the encryption key");}
    }
}
