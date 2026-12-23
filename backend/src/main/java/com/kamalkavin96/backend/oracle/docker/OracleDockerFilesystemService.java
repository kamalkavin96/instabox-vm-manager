package com.kamalkavin96.backend.oracle.docker;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.util.*;

import static com.kamalkavin96.backend.oracle.docker.OracleDockerWorkspaceService.error;
import static com.kamalkavin96.backend.oracle.docker.OracleDockerWorkspaceSshClient.quote;

@Service
@RequiredArgsConstructor
public class OracleDockerFilesystemService {
    public static final int MAX_FILE_BYTES = 8 * 1024 * 1024;
    public static final int MAX_PREVIEW_BYTES = 256 * 1024;
    private static final int MAX_ENTRIES = 1000;
    private final OracleDockerWorkspaceService workspace;
    private final OracleDockerWorkspaceSshClient ssh;

    public record Entry(String name, String type, long size, long modifiedEpochSeconds, String mode) {}
    public record Listing(String path, List<Entry> entries, boolean truncated) {}
    public record Operation(String action, String path, String destination, Boolean confirmed) {}

    public Listing list(OracleDockerTarget machine, String kind, String id, String path) {
        String p = normalize(path);
        byte[] result = run(machine, kind, id, "list", p, "", MAX_ENTRIES, false, null, 2 * 1024 * 1024);
        String[] data = new String(result, StandardCharsets.UTF_8).split("\\x00", -1);
        if (data.length < 4 || !"CMFS1".equals(data[0])) throw error(HttpStatus.BAD_GATEWAY, "Unexpected directory listing.");
        var entries = new ArrayList<Entry>();
        boolean skipped = false;
        int i = 1;
        try {
            while (i < data.length && "E".equals(data[i])) {
                if (i + 5 >= data.length || entries.size() > MAX_ENTRIES) throw new IllegalArgumentException();
                String name = data[i+1], type = data[i+2];
                if (name.isEmpty() || name.contains("/") || name.equals(".") || name.equals("..") || name.indexOf('\uFFFD') >= 0
                        || !Set.of("dir", "file", "link", "other").contains(type)) skipped = true;
                else entries.add(new Entry(name, type, Long.parseLong(data[i+3]), Long.parseLong(data[i+4]), data[i+5]));
                i += 6;
            }
            if (i + 2 != data.length - 1 || !"Z".equals(data[i]) || !Set.of("0","1").contains(data[i+1]))
                throw new IllegalArgumentException();
        } catch (RuntimeException e) { throw error(HttpStatus.BAD_GATEWAY, "Invalid or incomplete directory listing."); }
        boolean truncated = skipped || "1".equals(data[i+1]);
        entries.sort(Comparator.comparing((Entry e) -> !"dir".equals(e.type())).thenComparing(Entry::name, String.CASE_INSENSITIVE_ORDER));
        return new Listing(p, entries, truncated);
    }

    public byte[] read(OracleDockerTarget machine, String kind, String id, String path, boolean preview) {
        String p = nonRoot(path);
        int max = preview ? MAX_PREVIEW_BYTES : MAX_FILE_BYTES;
        byte[] output = run(machine, kind, id, "read", p, "", max + 1, false, null, max + 1);
        if (output.length > max) throw error(HttpStatus.PAYLOAD_TOO_LARGE, preview ? "Preview limited to 256 KiB. Download the file instead." : "Download limited to 8 MiB.");
        return output;
    }

    public void write(OracleDockerTarget machine, String kind, String id, String path, boolean overwrite, byte[] input) {
        if (input.length > MAX_FILE_BYTES) throw error(HttpStatus.PAYLOAD_TOO_LARGE, "Upload limited to 8 MiB.");
        run(machine, kind, id, "write", nonRoot(path), "", input.length, overwrite, input, 8192);
    }

    public void operate(OracleDockerTarget machine, String kind, String id, Operation op) {
        if (op == null || op.action() == null || !Set.of("mkdir","rename","delete").contains(op.action()))
            throw error(HttpStatus.BAD_REQUEST, "Unsupported file operation.");
        if ("delete".equals(op.action()) && !Boolean.TRUE.equals(op.confirmed()))
            throw error(HttpStatus.BAD_REQUEST, "Confirm the delete operation.");
        String path = nonRoot(op.path());
        String destination = "rename".equals(op.action()) ? nonRoot(op.destination()) : "";
        if (path.equals(destination)) throw error(HttpStatus.BAD_REQUEST, "Source and destination must differ.");
        run(machine, kind, id, op.action(), path, destination, 0, false, null, 8192);
    }

    private byte[] run(OracleDockerTarget machine, String kind, String id, String action, String path, String dest, int count,
                       boolean overwrite, byte[] input, int maxOutput) {
        workspace.requireMachine(machine);
        String args = " " + quote(action) + " " + quote(path) + " " + quote(dest) + " " + count + " " + overwrite;
        String command = switch (kind) {
            case "containers" -> OracleDockerCommands.DOCKER + "exec -i "
                    + OracleDockerWorkspaceService.fullId(id) + " /bin/sh -c " + quote(OracleDockerFilesystemScripts.CONTAINER) + " cm-fs" + args;
            case "volumes" -> "sudo -n python3 -c " + quote(OracleDockerFilesystemScripts.VOLUME)
                    + " " + quote(workspace.volumeRoot(machine, id)) + args;
            default -> throw error(HttpStatus.BAD_REQUEST, "File browser supports containers and ordinary local volumes.");
        };
        var result = ssh.execute(machine, command, input, maxOutput, 60);
        OracleDockerWorkspaceService.check(result, "Docker file operation failed.");
        return result.output();
    }

    static String normalize(String path) {
        if (path == null || !path.startsWith("/") || path.indexOf('\0') >= 0 || path.getBytes(StandardCharsets.UTF_8).length > 4096)
            throw error(HttpStatus.BAD_REQUEST, "Provide a valid absolute path.");
        var segments = new ArrayList<String>();
        for (String segment : path.split("/")) {
            if (segment.isEmpty() || segment.equals(".")) continue;
            if (segment.equals("..")) throw error(HttpStatus.BAD_REQUEST, "Parent traversal is not allowed. Use an absolute path.");
            segments.add(segment);
        }
        return "/" + String.join("/", segments);
    }
    private String nonRoot(String path) {
        String result = normalize(path);
        if ("/".equals(result)) throw error(HttpStatus.BAD_REQUEST, "Root cannot be modified or downloaded.");
        return result;
    }
}
