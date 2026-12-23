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
    public record Entry(String name,String path,boolean directory,boolean symbolicLink,long size,long modified,String type,String permission,int uid,int gid) {}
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
                x.getAttributes().getType()==FileMode.Type.SYMLINK, x.getAttributes().getSize(),x.getAttributes().getMtime(),
                x.getAttributes().getType().name(),String.format("%04o",x.getAttributes().getMode().getMask()&07777),x.getAttributes().getUID(),x.getAttributes().getGID()))
            .sorted(Comparator.comparing(Entry::directory).reversed().thenComparing(Entry::name,String.CASE_INSENSITIVE_ORDER))
            .limit(10001).collect(Collectors.toList());
        if(rows.size()>10000) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,"Directory contains more than 10000 entries");
        return new Listing(real,rows);
    }
    public Listing list(String tenancy,String id,String path) throws IOException {
        try(var l=ssh.connect(tenancy,id);var s=l.ssh().newSFTPClient()){return list(s,path);}
    }
    public record ItemResult(String path,boolean success,String message) {}
    public void operation(String tenancy,String id,Operation op) throws IOException {
        try(var l=ssh.connect(tenancy,id);var s=l.ssh().newSFTPClient()){operation(s,op);}
    }
    private void operation(SFTPClient s,Operation op) throws IOException {
        if(op==null||op.action()==null)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid operation");
        String p=valid(op.path());
        // Reject dot segments on mutations, including lexical aliases of root.
        if(p.matches("/+")||Arrays.stream(p.split("/")).anyMatch(part->part.equals(".")||part.equals("..")))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Root or relative traversal mutation is not allowed");
        switch(op.action()){
            case "mkdir" -> s.mkdir(p);
            case "touch" -> {try(var f=s.open(p,EnumSet.of(OpenMode.CREAT,OpenMode.EXCL,OpenMode.WRITE))){}}
            case "rename", "move" -> {
                String target=valid(op.target());
                if(target.matches("/+")||Arrays.stream(target.split("/")).anyMatch(part->part.equals(".")||part.equals("..")))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid destination");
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
    public List<ItemResult> batch(String tenancy,String id,List<Operation> operations) throws IOException {
        if(operations==null||operations.isEmpty()||operations.size()>50)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Choose 1–50 operations");
        List<ItemResult> result=new ArrayList<>();
        try(var l=ssh.connect(tenancy,id);var s=l.ssh().newSFTPClient()){
            for(var op:operations){
                if(op==null){result.add(new ItemResult("",false,"Invalid operation"));continue;}
                try{operation(s,op);result.add(new ItemResult(op.path(),true,"Completed"));}
                catch(IOException|ResponseStatusException e){result.add(new ItemResult(op.path(),false,"Operation failed; verify file, permissions or destination"));}
            }
        }
        return result;
    }
    public List<ItemResult> batchUpload(String tenancy,String id,String directory,List<org.springframework.web.multipart.MultipartFile> files) throws IOException {
        if(files==null||files.isEmpty()||files.size()>20||files.stream().mapToLong(org.springframework.web.multipart.MultipartFile::getSize).sum()>MAX_UPLOAD)
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,"Batch limit is 20 files and 100 MiB total");
        List<ItemResult> result=new ArrayList<>();
        try(var l=ssh.connect(tenancy,id);var s=l.ssh().newSFTPClient()){
            var real=s.canonicalize(valid(directory));
            if(s.stat(real).getType()!=FileMode.Type.DIRECTORY)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Destination must be a directory");
            for(var file:files){
                String name=file.getOriginalFilename();
                if(name==null||name.isBlank()||name.length()>255||name.contains("/")||name.contains("\\")||name.indexOf(0)>=0||Set.of(".","..").contains(name)){
                    result.add(new ItemResult(name,false,"Invalid file name"));continue;
                }
                String target=(real.endsWith("/")?real:real+"/")+name;
                try(var in=file.getInputStream()){
                    upload(s,target,in,file.getSize());result.add(new ItemResult(name,true,"Uploaded"));
                }catch(IOException|ResponseStatusException e){result.add(new ItemResult(name,false,"Upload failed; verify destination and permissions"));}
            }
        }
        return result;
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
        try(var l=ssh.connect(tenancy,id);var s=l.ssh().newSFTPClient()){upload(s,path,in,size);}
    }
    private void upload(SFTPClient s,String path,InputStream in,long size) throws IOException {
        path=valid(path);
        if(size<0||size>MAX_UPLOAD)throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,"Upload limit is 100 MiB");
        boolean created=false;
        try(var f=s.open(path,EnumSet.of(OpenMode.CREAT,OpenMode.EXCL,OpenMode.WRITE))){
            created=true;
            byte[] buffer=new byte[65536];long offset=0;int n;
            while((n=in.read(buffer))!=-1){offset+=n;if(offset>MAX_UPLOAD||offset>size)throw new IOException("Upload limit exceeded");f.write(offset-n,buffer,0,n);}
            if(offset!=size)throw new IOException("Incomplete upload");
        }catch(IOException e){
            if(created)try{s.rm(path);}catch(IOException ignored){}
            throw e;
        }
    }
    public void downloadZip(String tenancy,String id,List<String> paths,OutputStream output) throws IOException {
        if(paths==null||paths.isEmpty()||paths.size()>20)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Select 1–20 regular files");
        try(var lease=ssh.connect(tenancy,id);var s=lease.ssh().newSFTPClient()){
            long total=0;Set<String> names=new HashSet<>();
            for(var path:paths){
                var attr=s.lstat(valid(path));String name=path.substring(path.lastIndexOf('/')+1);
                if(attr.getType()!=FileMode.Type.REGULAR||name.isBlank()||name.contains("\\")||!names.add(name))
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Select unique regular file names");
                total=Math.addExact(total,attr.getSize());
                if(total>MAX_UPLOAD)throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,"ZIP limit is 100 MiB");
            }
            try(var zip=new java.util.zip.ZipOutputStream(output)){
                byte[] b=new byte[65536];long written=0;
                for(var path:paths){
                    zip.putNextEntry(new java.util.zip.ZipEntry(path.substring(path.lastIndexOf('/')+1)));
                    try(var f=s.open(path,EnumSet.of(OpenMode.READ))){
                        long offset=0;int n;
                        while((n=f.read(offset,b,0,b.length))>0){written+=n;if(written>MAX_UPLOAD)throw new IOException("ZIP limit exceeded");zip.write(b,0,n);offset+=n;}
                    }
                    zip.closeEntry();
                }
                zip.finish();
            }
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
