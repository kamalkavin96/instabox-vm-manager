package com.kamalkavin96.backend.oracle.workspace;

import com.kamalkavin96.backend.oracle.entity.OracleInstanceEntity;
import com.kamalkavin96.backend.oracle.repository.OracleInstanceRepository;
import com.kamalkavin96.backend.oracle.security.OracleCredentialEncryptionService;
import lombok.RequiredArgsConstructor;
import net.schmizz.sshj.SSHClient;
import net.schmizz.sshj.connection.channel.direct.Session;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.io.*;
import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class OracleSshService {
    private final OracleInstanceRepository instances;
    private final OracleSshConfigRepository configs;
    private final OracleCredentialEncryptionService encryption;
    private final Semaphore slots = new Semaphore(12, true);
    public record ConfigInput(String username,String password,String fingerprint,int port,boolean privateAddress) { @Override public String toString(){return "ConfigInput[redacted]";} }
    public record ConfigView(boolean configured,String username,String fingerprint,int port,boolean privateAddress) {}

    public OracleInstanceEntity instance(String tenancy,String id) {
        return instances.findByTenancyIdAndInstanceId(tenancy,id).orElseThrow(
            () -> new ResponseStatusException(HttpStatus.NOT_FOUND,"Instance not found"));
    }
    public ConfigView view(String tenancy,String id) {
        return configs.findById(instance(tenancy,id).getId())
            .map(c -> new ConfigView(true,c.getUsername(),c.getFingerprint(),c.getPort(),c.isPrivateAddress()))
            .orElse(new ConfigView(false,"","",22,false));
    }
    public ConfigView save(String tenancy,String id,ConfigInput input) {
        var vm=instance(tenancy,id);
        if (input.username()==null || !input.username().matches("[a-zA-Z0-9_.@-]{1,128}")
            || input.password()==null || input.password().isEmpty() || input.password().length()>1024
            || input.port()<1 || input.port()>65535 || input.fingerprint()==null
            || !input.fingerprint().matches("SHA256:[A-Za-z0-9+/]{43}=?"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Username, password, valid port and SHA256 host key fingerprint required");
        OracleSshConfig c=new OracleSshConfig();
        c.setInstanceDbId(vm.getId()); c.setUsername(input.username());
        c.setEncryptedPassword(encryption.encrypt(input.password()));
        c.setFingerprint(input.fingerprint().endsWith("=")?input.fingerprint():input.fingerprint()+"=");
        c.setPort(input.port()); c.setPrivateAddress(input.privateAddress());
        configs.save(c);
        return view(tenancy,id);
    }
    public void remove(String tenancy,String id) { configs.deleteById(instance(tenancy,id).getId()); }
    public Lease connect(String tenancy,String id) {
        var vm=instance(tenancy,id);
        var c=configs.findById(vm.getId()).orElseThrow(
            ()->new ResponseStatusException(HttpStatus.CONFLICT,"Configure SSH credentials first"));
        if (!"RUNNING".equals(vm.getLifecycleState())) throw new ResponseStatusException(HttpStatus.CONFLICT,"Instance is not running");
        String host=c.isPrivateAddress()?vm.getPrivateIp():vm.getPublicIp();
        if (host==null || !host.matches("[0-9.]{7,15}")) throw new ResponseStatusException(HttpStatus.CONFLICT,"Selected IPv4 address is unavailable");
        try {
            var address=InetAddress.getByName(host);
            if(address.isAnyLocalAddress() || address.isLoopbackAddress() || address.isLinkLocalAddress() || address.isMulticastAddress())
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Unsupported SSH destination");
        } catch (java.net.UnknownHostException e) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Invalid instance address"); }
        if(!slots.tryAcquire()) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"SSH capacity reached; retry later");
        SSHClient ssh=null;
        try {
            ssh=new SSHClient();
            ssh.addHostKeyVerifier(c.getFingerprint());
            ssh.setConnectTimeout(10000); ssh.setTimeout(20000);
            ssh.connect(host,c.getPort());
            ssh.authPassword(c.getUsername(),encryption.decrypt(c.getEncryptedPassword()));
            return new Lease(ssh,slots);
        } catch(Exception e) {
            if(ssh!=null) try {ssh.close();}catch(IOException ignored){}
            slots.release();
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"SSH connection failed; verify reachability, credentials and pinned host key");
        }
    }
    public String command(SSHClient ssh,String fixedCommand) throws IOException {
        try(Session session=ssh.startSession(); Session.Command cmd=session.exec(fixedCommand)) {
            // Bound both output size and total command duration; no caller-supplied command.
            var reader = new java.util.concurrent.FutureTask<byte[]>(() -> cmd.getInputStream().readNBytes(262145));
            Thread.startVirtualThread(reader);
            byte[] output;
            try {
                output=reader.get(15,TimeUnit.SECONDS);
                if(output.length>262144) throw new IOException("Command output limit exceeded");
                cmd.join(3,TimeUnit.SECONDS);
                if(cmd.getExitStatus()==null || cmd.getExitStatus()!=0) throw new IOException("Remote command failed");
            } catch (java.util.concurrent.TimeoutException | java.util.concurrent.ExecutionException e) {
                reader.cancel(true); throw new IOException("Remote command timed out or failed",e);
            } catch (InterruptedException e) {
                reader.cancel(true);Thread.currentThread().interrupt();throw new IOException("Remote command interrupted",e);
            }
            return new String(output,StandardCharsets.UTF_8);
        }
    }
    public Map<String,String> inspectHost(String tenancy,String id) throws IOException {
        try(Lease l=connect(tenancy,id)) {
            return Map.of("listeners",command(l.ssh(),"ss -H -lntu"),"mounts",command(l.ssh(),"findmnt -rn -o TARGET,SOURCE,FSTYPE,OPTIONS"));
        }
    }
    public Map<String,String> metrics(String tenancy,String id) throws IOException {
        // One fixed command/channel: avoids seven sequential channel handshakes.
        String script = """
                set -e
                export LC_ALL=C
                printf '\n__OCI_METRIC_uptime__\n'; uptime
                printf '\n__OCI_METRIC_memory__\n'; free -b
                printf '\n__OCI_METRIC_disks__\n'; df -B1 -P
                printf '\n__OCI_METRIC_load__\n'; cat /proc/loadavg
                printf '\n__OCI_METRIC_cpu__\n'; head -n 1 /proc/stat; sleep 1; head -n 1 /proc/stat
                printf '\n__OCI_METRIC_network__\n'; cat /proc/net/dev
                printf '\n__OCI_METRIC_uptimeSeconds__\n'; cat /proc/uptime
                """;
        try(Lease l=connect(tenancy,id)) {
            var raw=command(l.ssh(),script);
            Map<String,String> output=new java.util.LinkedHashMap<>();
            var matcher=java.util.regex.Pattern.compile("(?m)^__OCI_METRIC_([a-zA-Z]+)__[ \t]*$").matcher(raw);
            String key=null;int start=0;
            while(matcher.find()){
                if(key!=null)output.put(key,raw.substring(start,matcher.start()).trim());
                key=matcher.group(1);start=matcher.end();
            }
            if(key!=null)output.put(key,raw.substring(start).trim());
            return output;
        }
    }
    public static final class Lease implements AutoCloseable {
        private final SSHClient ssh;
        private final Semaphore slots;
        private boolean closed;
        Lease(SSHClient ssh,Semaphore slots){this.ssh=ssh;this.slots=slots;}
        public SSHClient ssh(){return ssh;}
        @Override public synchronized void close(){if(!closed){closed=true;try{ssh.close();}catch(IOException ignored){}finally{slots.release();}}}
    }
}
