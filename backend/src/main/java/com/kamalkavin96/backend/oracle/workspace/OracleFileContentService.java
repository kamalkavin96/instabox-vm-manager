package com.kamalkavin96.backend.oracle.workspace;

import lombok.RequiredArgsConstructor;
import net.schmizz.sshj.sftp.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.io.*;
import java.nio.ByteBuffer;
import java.nio.charset.*;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.*;
import java.util.concurrent.Semaphore;

@Service
@RequiredArgsConstructor
public class OracleFileContentService {
    public static final int TEXT_LIMIT=1024*1024;
    public static final int IMAGE_LIMIT=8*1024*1024;
    private final OracleSshService ssh;
    private final Semaphore[] locks=java.util.stream.IntStream.range(0,128).mapToObj(i->new Semaphore(1,true)).toArray(Semaphore[]::new);
    public record Content(String path,String content,String version,int size,long modified,String permissions){}
    public record Update(String path,String version,String content){}
    private record Snapshot(byte[] bytes,FileAttributes attributes,String version){}
    private static ResponseStatusException fail(HttpStatus status,String message){return new ResponseStatusException(status,message);}
    private static String valid(String path){
        if(path==null||!path.startsWith("/")||path.length()>4096||path.indexOf(0)>=0||path.endsWith("/")||Arrays.stream(path.split("/")).anyMatch(x->x.equals(".")||x.equals("..")))
            throw fail(HttpStatus.BAD_REQUEST,"Invalid absolute file path");
        return path;
    }
    private static String canonical(SFTPClient s,String path)throws IOException{
        String p=valid(path);int slash=p.lastIndexOf('/');
        String parent=s.canonicalize(slash==0?"/":p.substring(0,slash));
        return (parent.endsWith("/")?parent:parent+"/")+p.substring(slash+1);
    }
    private static byte[] read(SFTPClient s,String path,int limit)throws IOException{
        var attr=s.lstat(path);
        if(attr.getType()!=FileMode.Type.REGULAR)throw fail(HttpStatus.BAD_REQUEST,"Only regular files can be opened; symbolic links are not edited.");
        if(attr.getSize()>limit)throw fail(HttpStatus.PAYLOAD_TOO_LARGE,"File exceeds preview or editor limit; download it instead.");
        try(var f=s.open(path,EnumSet.of(OpenMode.READ));var out=new ByteArrayOutputStream()){
            byte[] buffer=new byte[32768];long offset=0;int n;
            while((n=f.read(offset,buffer,0,buffer.length))>0){
                offset+=n;if(offset>limit)throw fail(HttpStatus.PAYLOAD_TOO_LARGE,"File grew beyond the limit.");
                out.write(buffer,0,n);
            }
            return out.toByteArray();
        }
    }
    private static String version(byte[] bytes,FileAttributes attr){
        try{
            var hash=MessageDigest.getInstance("SHA-256");
            hash.update(bytes);
            hash.update((":"+attr.getMtime()+":"+attr.getMode().getMask()+":"+attr.getUID()+":"+attr.getGID()).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash.digest());
        }catch(NoSuchAlgorithmException e){throw new IllegalStateException(e);}
    }
    private static Snapshot snapshot(SFTPClient s,String path)throws IOException{
        var before=s.lstat(path);byte[] bytes=read(s,path,TEXT_LIMIT);var after=s.lstat(path);
        if(before.getSize()!=after.getSize()||before.getMtime()!=after.getMtime()||after.getSize()!=bytes.length||after.getType()!=FileMode.Type.REGULAR)
            throw fail(HttpStatus.CONFLICT,"File changed while being read. Reload and try again.");
        return new Snapshot(bytes,after,version(bytes,after));
    }
    private static String decode(byte[] bytes){
        try{
            String value=StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT).onUnmappableCharacter(CodingErrorAction.REPORT).decode(ByteBuffer.wrap(bytes)).toString();
            if(value.indexOf(0)>=0)throw fail(HttpStatus.UNSUPPORTED_MEDIA_TYPE,"Binary file; download it instead.");
            return value;
        }catch(CharacterCodingException e){throw fail(HttpStatus.UNSUPPORTED_MEDIA_TYPE,"File is not UTF-8 text; download it instead.");}
    }
    private static Content content(String path,Snapshot snapshot){
        return new Content(path,decode(snapshot.bytes()),snapshot.version(),snapshot.bytes().length,snapshot.attributes().getMtime(),String.format("%04o",snapshot.attributes().getMode().getMask()&07777));
    }
    public Content read(String tenancy,String instance,String path)throws IOException{
        try(var lease=ssh.connect(tenancy,instance);var s=lease.ssh().newSFTPClient()){
            String p=canonical(s,path);return content(p,snapshot(s,p));
        }
    }
    public byte[] preview(String tenancy,String instance,String path)throws IOException{
        try(var lease=ssh.connect(tenancy,instance);var s=lease.ssh().newSFTPClient()){
            return read(s,canonical(s,path),IMAGE_LIMIT);
        }
    }
    public Content write(String tenancy,String instance,Update body)throws IOException{
        if(body==null||body.content()==null||body.version()==null||!body.version().matches("[a-f0-9]{64}"))throw fail(HttpStatus.BAD_REQUEST,"File content and version are required.");
        String requested=valid(body.path());
        byte[] bytes=body.content().getBytes(StandardCharsets.UTF_8);
        if(bytes.length>TEXT_LIMIT)throw fail(HttpStatus.PAYLOAD_TOO_LARGE,"Editor limit is 1 MiB.");
        decode(bytes);
        var lock=locks[Math.floorMod(Objects.hash(tenancy,instance),locks.length)];
        if(!lock.tryAcquire())throw fail(HttpStatus.CONFLICT,"Another file save is in progress.");
        try(var lease=ssh.connect(tenancy,instance);var s=lease.ssh().newSFTPClient()){
            String path=canonical(s,requested);
            Snapshot current=snapshot(s,path);
            if(!current.version().equals(body.version()))throw fail(HttpStatus.CONFLICT,"Remote file changed. Reload before saving.");
            var attr=current.attributes();
            // Do not silently remove privilege bits or change an executable's special attributes.
            if((attr.getMode().getMask()&07000)!=0)throw fail(HttpStatus.CONFLICT,"Editing files with special permissions is not supported.");
            // Stage privately in the same directory; never truncate the original.
            String temp=path.substring(0,path.lastIndexOf('/')+1)+".cloud-manager-"+UUID.randomUUID()+".tmp";
            boolean created=false,renamed=false;
            try{
                try(var f=s.open(temp,EnumSet.of(OpenMode.CREAT,OpenMode.EXCL,OpenMode.WRITE),new FileAttributes.Builder().withPermissions(0600).build())){
                    created=true;
                    for(int i=0;i<bytes.length;i+=32768)f.write(i,bytes,i,Math.min(32768,bytes.length-i));
                }
                var tempAttr=s.lstat(temp);
                if(tempAttr.getUID()!=attr.getUID()||tempAttr.getGID()!=attr.getGID())
                    s.setattr(temp,new FileAttributes.Builder().withUIDGID(attr.getUID(),attr.getGID()).build());
                s.chmod(temp,attr.getMode().getMask()&0777);
                var staged=s.lstat(temp);
                if(staged.getUID()!=attr.getUID()||staged.getGID()!=attr.getGID()||(staged.getMode().getMask()&0777)!=(attr.getMode().getMask()&0777))
                    throw fail(HttpStatus.CONFLICT,"Could not preserve file ownership or permissions.");
                if(!snapshot(s,path).version().equals(body.version()))throw fail(HttpStatus.CONFLICT,"Remote file changed during save. Reload.");
                // SSHJ uses the server's atomic/native rename support. No delete-then-rename fallback.
                s.rename(temp,path,EnumSet.of(RenameFlags.OVERWRITE,RenameFlags.ATOMIC));
                renamed=true;
                return content(path,snapshot(s,path));
            }finally{if(created&&!renamed)try{s.rm(temp);}catch(IOException ignored){}}
        }finally{lock.release();}
    }
}
