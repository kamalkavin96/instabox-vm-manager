package com.kamalkavin96.backend.oracle.workspace;

import lombok.RequiredArgsConstructor;
import net.schmizz.sshj.sftp.*;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.io.*;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OracleSftpService {
    private final OracleSshService ssh;
    public record Entry(String name,String path,boolean directory,boolean symbolicLink,long size,long modified) {}
    public record Listing(String path,List<Entry> entries) {}
    public record Operation(String action,String path,String target) {}
    private static final long MAX_UPLOAD=100L*1024*1024;
    private static String valid(String path) {
        if(path==null || path.isBlank() || path.length()>4096 || path.indexOf(0)>=0)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid path");
        return path;
    }
    public Listing list(SFTPClient sftp,String path) throws IOException {
        String real=sftp.canonicalize(valid(path));
        List<Entry> rows=sftp.ls(real).stream().filter(x->!Set.of(".","..").contains(x.getName()))
            .map(x->new Entry(x.getName(), x.getPath(), x.isDirectory(),
                x.getAttributes().getType()==FileMode.Type.SYMLINK, x.getAttributes().getSize(),x.getAttributes().getMtime()))
            .sorted(Comparator.comparing(Entry::directory).reversed().thenComparing(Entry::name,String.CASE_INSENSITIVE_ORDER))
            .limit(10001).collect(Collectors.toList());
        if(rows.size()>10000) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,"Directory contains more than 10000 entries");
        return new Listing(real,rows);
    }
    public Listing list(String tenancy,String id,String path) throws IOException {
        try(var l=ssh.connect(tenancy,id);var s=l.ssh().newSFTPClient()){return list(s,path);}
    }
    public void operation(String tenancy,String id,Operation op) throws IOException {
        String p=valid(op.path());
        if(Set.of("/",".","..").contains(p)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Root operation is not allowed");
        try(var l=ssh.connect(tenancy,id);var s=l.ssh().newSFTPClient()){
            switch(op.action()){
                case "mkdir" -> s.mkdir(p);
                case "touch" -> {try(var f=s.open(p,EnumSet.of(OpenMode.CREAT,OpenMode.EXCL,OpenMode.WRITE))){}}
                case "rename", "move" -> {
                    String target=valid(op.target());
                    if(s.statExistence(target)!=null)throw new ResponseStatusException(HttpStatus.CONFLICT,"Destination already exists");
                    s.rename(p,target);
                }
                case "copy" -> copy(s,p,valid(op.target()));
                case "chmod" -> {
                    String mode=op.target();
                    if(mode==null || !mode.matches("[0-7]{3}"))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Use a three-digit octal permission such as 640");
                    if(s.lstat(p).getType()==FileMode.Type.SYMLINK)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Permission changes on symlinks are not supported");
                    s.chmod(p,Integer.parseInt(mode,8));
                }
                case "delete" -> { if(s.lstat(p).getType()==FileMode.Type.DIRECTORY) s.rmdir(p); else s.rm(p); }
                default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Unsupported file operation");
            }
        }
    }
    private void copy(SFTPClient s,String source,String target) throws IOException {
        if(s.lstat(source).getType()!=FileMode.Type.REGULAR || s.stat(source).getSize()>MAX_UPLOAD)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Copy supports regular files up to 100 MiB");
        boolean created=false;
        try(var in=s.open(source,EnumSet.of(OpenMode.READ))) {
            try(var out=s.open(target,EnumSet.of(OpenMode.CREAT,OpenMode.EXCL,OpenMode.WRITE))) {
                created=true;
                byte[] b=new byte[32768];long offset=0;int n;
                while((n=in.read(offset,b,0,b.length))>0){
                    if(offset+n>MAX_UPLOAD)throw new IOException("Copy limit exceeded");
                    out.write(offset,b,0,n);offset+=n;
                }
            }
        } catch(IOException e){
            if(created)try{s.rm(target);}catch(IOException ignored){}
            throw e;
        }
    }
    public void upload(String tenancy,String id,String path,InputStream in,long size) throws IOException {
        if(size<0 || size>MAX_UPLOAD) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,"Upload limit is 100 MiB");
        try(var l=ssh.connect(tenancy,id);var s=l.ssh().newSFTPClient();var f=s.open(valid(path),EnumSet.of(OpenMode.CREAT,OpenMode.EXCL,OpenMode.WRITE))){
            byte[] buffer=new byte[32768]; long offset=0; int n;
            while((n=in.read(buffer))!=-1){offset+=n;if(offset>MAX_UPLOAD)throw new IOException("Upload limit exceeded");f.write(offset-n,buffer,0,n);}
        }
    }
    public void download(SFTPClient s,String path,OutputStream out) throws IOException {
        path=valid(path);
        if(s.stat(path).getType()!=FileMode.Type.REGULAR) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Only regular files can be downloaded");
        try(var f=s.open(path,EnumSet.of(OpenMode.READ))){
            byte[] b=new byte[32768]; long offset=0; int n;
            while((n=f.read(offset,b,0,b.length))>0){out.write(b,0,n);offset+=n;}
        }
    }
    public void download(String tenancy,String id,String path,OutputStream out) throws IOException {
        try(var l=ssh.connect(tenancy,id);var s=l.ssh().newSFTPClient()){download(s,path,out);}
    }
}
