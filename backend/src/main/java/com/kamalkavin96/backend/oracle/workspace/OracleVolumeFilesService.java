package com.kamalkavin96.backend.oracle.workspace;

import com.kamalkavin96.backend.oracle.client.OracleVolumeAttachmentApiClient;
import com.kamalkavin96.backend.oracle.repository.OracleStorageRepository;
import com.kamalkavin96.backend.oracle.enums.OracleStorageType;
import lombok.RequiredArgsConstructor;
import net.schmizz.sshj.SSHClient;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.io.OutputStream;
import java.util.*;

@Service
@RequiredArgsConstructor
public class OracleVolumeFilesService {
    private final OracleStorageRepository volumes;
    private final OracleVolumeAttachmentApiClient attachments;
    private final OracleSshService ssh;
    private final OracleSftpService files;
    public record Mount(String path,String device,String fileSystem,String majorMinor){}
    private String device(String tenancy,String volumeId,String instanceId){
        var volume=volumes.findByTenancyIdAndResourceId(tenancy,volumeId).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Volume not found"));
        var vm=ssh.instance(tenancy,instanceId);
        if(!Objects.equals(volume.getRegion(),vm.getRegion()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Volume and instance regions differ");
        for(var attachment:attachments.getAttachments(volume,vm.getCompartmentId())){
            if(!instanceId.equals(attachment.get("instanceId")) || !"ATTACHED".equalsIgnoreCase(String.valueOf(attachment.get("lifecycleState"))))continue;
            Object device=attachment.get("device");
            if(volume.getResourceType()==OracleStorageType.BOOT_VOLUME)device="/dev/oracleoci/oraclevda";
            if(device instanceof String path && path.matches("/dev/oracleoci/[a-zA-Z0-9_-]+"))return path;
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Attachment has no supported consistent OCI device path; verify on the compute instance");
        }
        throw new ResponseStatusException(HttpStatus.CONFLICT,"Volume is not attached to this instance");
    }
    private static String quote(String text){return "'"+text.replace("'","'\\''")+"'";}
    private List<Mount> mounts(SSHClient client,String device) throws IOException {
        Set<String> numbers=new HashSet<>(Arrays.asList(ssh.command(client,"lsblk -nr -o MAJ:MIN -- "+quote(device)).trim().split("\\s+")));
        List<Mount> result=new ArrayList<>();
        for(String line:ssh.command(client,"findmnt -rn -o MAJ:MIN,TARGET,FSTYPE").split("\\R")){
            String[] p=line.trim().split("\\s+",3);
            if(p.length==3 && numbers.contains(p[0]) && p[1].startsWith("/") && !p[1].contains("\\"))result.add(new Mount(p[1],device,p[2],p[0]));
        }
        return result;
    }
    public List<Mount> mounts(String tenancy,String volume,String instance) throws IOException {
        String device=device(tenancy,volume,instance);
        try(var l=ssh.connect(tenancy,instance)){return mounts(l.ssh(),device);}
    }
    private String verified(SSHClient sshClient,net.schmizz.sshj.sftp.SFTPClient s,String device,String root,String path) throws IOException{
        var mount=mounts(sshClient,device).stream().filter(m->m.path().equals(root)).findFirst()
            .orElseThrow(()->new ResponseStatusException(HttpStatus.CONFLICT,"Mount no longer matches volume"));
        if(path==null || path.length()>4096 || path.indexOf(0)>=0)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid path");
        String real=s.canonicalize(path);
        if(!real.equals(root)&&!real.startsWith(root.equals("/")?"/":root+"/"))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Path outside volume mount");
        String actual=ssh.command(sshClient,"findmnt -rn -T "+quote(real)+" -o MAJ:MIN").trim();
        if(!mount.majorMinor().equals(actual))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Path crosses into another filesystem");
        return real;
    }
    public OracleSftpService.Listing list(String tenancy,String volume,String instance,String root,String path) throws IOException{
        String device=device(tenancy,volume,instance);
        try(var l=ssh.connect(tenancy,instance);var s=l.ssh().newSFTPClient()){
            return files.list(s,verified(l.ssh(),s,device,root,path));
        }
    }
    public void download(String tenancy,String volume,String instance,String root,String path,OutputStream out) throws IOException{
        String device=device(tenancy,volume,instance);
        try(var l=ssh.connect(tenancy,instance);var s=l.ssh().newSFTPClient()){
            files.download(s,verified(l.ssh(),s,device,root,path),out);
        }
    }
}
