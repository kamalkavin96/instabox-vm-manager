package com.kamalkavin96.backend.instabox.services;

import com.kamalkavin96.backend.instabox.client.InstaboxSecretsApiClient;
import com.kamalkavin96.backend.instabox.dto.secrets.InstaboxSecretMetadata;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxOrganizationRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.util.*;

/** Live provider inventory. No local database tables or persistence of secret values. */
@Service
public class InstaboxSecretsService {
    private final InstaboxSecretsApiClient api;
    private final InstaboxOrganizationRepository organizations;
    private final InstaboxMachineRepository machines;
    private final ObjectMapper mapper;
    private final boolean enabled;
    private static final Set<String> RESERVED = Set.of("PATH","HOME","BASH_ENV","ENV","IFS");
    private static final Set<String> SENSITIVE = Set.of("value","values","secretvalue","secretvalues",
            "token","tokens","apikey","authorization","password","passwords","placeholder","placeholders",
            "credential","credentials","privatekey","accesskey","secretkey","encryptedvalue","ciphertext");
    private static final int MAX_VALUE = 65536, MAX_BATCH = 100, MAX_IMPORT_BYTES = 2 * 1024 * 1024;

    public InstaboxSecretsService(InstaboxSecretsApiClient api, InstaboxOrganizationRepository organizations,
            InstaboxMachineRepository machines, ObjectMapper mapper,
            @Value("${instabox.secrets.enabled:false}") boolean enabled) {
        this.api=api; this.organizations=organizations; this.machines=machines;
        this.mapper=mapper; this.enabled=enabled;
    }

    private void requireEnabled() {
        if (!enabled) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                "Secrets integration is disabled. Set INSTABOX_SECRETS_ENABLED=true on a trusted backend.");
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private String key(String orgId) {
        requireEnabled();
        if (orgId == null || !orgId.matches("[A-Za-z0-9_-]{1,128}")) throw bad("Invalid organization ID");
        var org=organizations.findByOrganizationId(orgId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND,"Organization not registered"));
        if (org.getApiKey()==null || org.getApiKey().isBlank())
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Organization API key is missing");
        return org.getApiKey();
    }

    private String orgForMachine(String id) {
        requireEnabled();
        if (id==null || !id.matches("m_[a-z2-7]{26}")) throw bad("Invalid sandbox ID");
        return machines.findByMachineId(id).map(machine -> machine.getOrganizationId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Machine or its organization is not registered"));
    }

    private static String validName(String name) {
        if (name==null || !name.matches("[A-Za-z_][A-Za-z0-9_]{0,127}"))
            throw bad("Use a valid environment variable name (maximum 128 characters)");
        return name;
    }

    private static String name(String name) {
        validName(name);
        if (RESERVED.contains(name) || name.startsWith("INSTABOX_") || name.startsWith("SSH_"))
            throw bad("This environment variable name is reserved");
        return name;
    }

    private static void object(JsonNode input, Set<String> allowed) {
        if (input==null || !input.isObject()) throw bad("Expected a JSON object");
        for (var entry:input.properties()) if (!allowed.contains(entry.getKey())) throw bad("Unknown request field");
    }

    private static String text(JsonNode input, String field) {
        if (!input.path(field).isTextual()) throw bad("Required text field: " + field);
        return input.path(field).asText();
    }

    private static String delivery(JsonNode input) {
        String value=text(input,"delivery");
        if (!"proxy".equals(value) && !"env".equals(value)) throw bad("Delivery must be proxy or env");
        return value;
    }

    private static List<String> hosts(JsonNode input, String delivery) {
        JsonNode node=input.path("hosts");
        if (node.isMissingNode()) {
            if ("env".equals(delivery)) return List.of();
            throw bad("Proxy delivery requires at least one host");
        }
        if (!node.isArray() || node.size()>32) throw bad("Hosts must be an array of up to 32 hostnames");
        Set<String> list=new LinkedHashSet<>();
        for (var host:node) {
            if (!host.isTextual()) throw bad("Invalid proxy host");
            String h=host.asText().trim().toLowerCase(Locale.ROOT);
            if (!"*".equals(h) && (h.length()>253 || !h.matches(
                    "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*")))
                throw bad("Use exact hostnames without a URL, port or partial wildcard");
            list.add(h);
        }
        if ("proxy".equals(delivery) && list.isEmpty()) throw bad("Proxy delivery requires at least one host");
        if ("env".equals(delivery) && !list.isEmpty()) throw bad("Direct delivery cannot have hosts");
        return List.copyOf(list);
    }

    private static String value(JsonNode node,String delivery) {
        if (!node.isTextual()) throw bad("A secret value must be text");
        String value=node.asText();
        if (value.getBytes(StandardCharsets.UTF_8).length>MAX_VALUE || value.indexOf(0)>=0)
            throw bad("Secret value exceeds 64 KiB or contains a NUL character");
        if ("proxy".equals(delivery) && (value.contains("\r") || value.contains("\n")))
            throw bad("Proxy secrets must fit in an HTTPS header; use direct delivery for multiline values");
        return value;
    }

    public List<InstaboxSecretMetadata> list(String orgId) {
        var result=api.list(orgId,key(orgId));
        JsonNode rows=secretListRows(result);
        List<InstaboxSecretMetadata> secrets=new ArrayList<>();
        Set<String> names = new HashSet<>();
        for (var row:rows) {
            if (!row.isObject() || !row.path("name").isTextual() ||
                    row.path("name").asText().isBlank() || !names.add(row.path("name").asText()))
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Invalid or duplicate secret metadata");
            List<String> hosts=new ArrayList<>();
            for (var host:row.path("hosts")) if (host.isTextual()) hosts.add(host.asText());
            secrets.add(new InstaboxSecretMetadata(string(row,"id"), string(row,"orgId"),
                    string(row,"name"),string(row,"delivery"),List.copyOf(hosts),
                    number(row,"version"),number(row,"size"),string(row,"createdAt"),string(row,"updatedAt")));
        }
        secrets.sort(Comparator.comparing(InstaboxSecretMetadata::name));
        return secrets;
    }

    /**
     * Normalize list response envelopes. A null collection from a successful list response
     * represents an empty list. Unknown/malformed envelopes are NOT treated as empty.
     */
    private JsonNode secretListRows(JsonNode response) {
        if (response == null)
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Missing secret metadata");
        JsonNode rows = findSecretList(response, 0);
        if (rows == null)
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Unsupported Instabox secret list envelope. Run the installer's --inspect diagnostic (shape only).");
        return rows;
    }

    private JsonNode findSecretList(JsonNode node, int depth) {
        if (depth > 3 || node == null || node.isMissingNode()) return null;
        if (node.isArray()) return node;
        // JSON null can be a nil list from the provider; a missing body is distinct.
        if (node.isNull()) return mapper.createArrayNode();
        if (!node.isObject()) return null;
        // A failed response must never be normalized to an empty successful list.
        if (node.hasNonNull("error") ||
                (node.has("success") && node.path("success").isBoolean() && !node.path("success").asBoolean()) ||
                (node.path("errors").isArray() && !node.path("errors").isEmpty())) return null;

        JsonNode found = null;
        // Explicit list fields, including alternate envelope names and nested list wrappers.
        for (String field : List.of("secrets", "orgSecrets", "org_secrets", "secretMetadata",
                "secretList", "items", "entries", "results")) {
            if (!node.has(field)) continue;
            JsonNode candidate = findSecretList(node.path(field), depth + 1);
            if (candidate == null || (found != null && !found.equals(candidate))) return null;
            found = candidate;
        }
        if (found != null) return found;

        // Generic wrappers must have an actual list or known list field, not merely null.
        for (String field : List.of("data", "result", "payload")) {
            if (!node.hasNonNull(field)) continue;
            JsonNode candidate = findSecretList(node.path(field), depth + 1);
            if (candidate == null || (found != null && !found.equals(candidate))) return null;
            found = candidate;
        }
        return found;
    }

    private static String string(JsonNode n,String field) {
        return n.path(field).isTextual()?n.path(field).asText():null;
    }

    private static Long number(JsonNode n,String field) {
        return n.path(field).isIntegralNumber()?n.path(field).asLong():null;
    }

    public void put(String orgId,String secret,JsonNode body) {
        String key=key(orgId);
        object(body,Set.of("delivery","hosts","value"));
        String mode=delivery(body);
        api.put(orgId,name(secret),key,Map.of("delivery",mode,"hosts",hosts(body,mode),
                "value",value(body.path("value"),mode)));
    }

    public void importSecrets(String orgId,JsonNode body) {
        String key=key(orgId);
        object(body,Set.of("delivery","hosts","values"));
        String mode=delivery(body);
        List<String> scope=hosts(body,mode);
        var input=body.path("values");
        if (!input.isObject() || input.size()==0 || input.size()>MAX_BATCH)
            throw bad("Import requires 1 to 100 secret entries");
        Map<String,String> values=new LinkedHashMap<>();
        long bytes=0;
        for (var entry:input.properties()) {
            String n=name(entry.getKey()), v=value(entry.getValue(),mode);
            bytes+=n.getBytes(StandardCharsets.UTF_8).length+v.getBytes(StandardCharsets.UTF_8).length;
            if (bytes>MAX_IMPORT_BYTES) throw bad("Import exceeds the 2 MiB Cloud Manager limit");
            values.put(n,v);
        }
        api.importSecrets(orgId,key,Map.of("delivery",mode,"hosts",scope,"values",values));
    }

    public void delete(String orgId,String secret) {
        api.delete(orgId,validName(secret),key(orgId));
    }

    public record MachineSecrets(String organizationId,JsonNode metadata) {}

    public MachineSecrets machine(String id) {
        String org=orgForMachine(id);
        return new MachineSecrets(org,metadata(api.machine(id,key(org))));
    }

    public MachineSecrets select(String id,JsonNode body) {
        String org=orgForMachine(id), key=key(org);
        object(body,Set.of("secrets","directSecrets","envSecrets"));
        if (body.size()==0) throw bad("Specify at least one selection");
        if (body.has("directSecrets") && body.has("envSecrets"))
            throw bad("Send directSecrets or envSecrets, not both");
        Map<String,Object> payload=new LinkedHashMap<>();
        if (body.has("secrets")) {
            var selection=body.path("secrets");
            if (selection.isTextual() && "all".equals(selection.asText())) payload.put("secrets","all");
            else payload.put("secrets",names(selection,1000));
        }
        if (body.has("envSecrets")) payload.put("envSecrets",names(body.path("envSecrets"),64));
        if (body.has("directSecrets")) {
            var refs=body.path("directSecrets");
            if (!refs.isArray() || refs.size()>64) throw bad("At most 64 direct references are allowed");
            List<Map<String,String>> direct=new ArrayList<>();
            Set<String> destinations=new HashSet<>();
            for (var ref:refs) {
                object(ref,Set.of("secret","env","file"));
                String secret=name(text(ref,"secret"));
                if (!ref.has("env") && !ref.has("file")) throw bad("Select an environment variable or file destination");
                Map<String,String> item=new LinkedHashMap<>();
                item.put("secret",secret);
                if (ref.has("env")) {
                    String env=name(text(ref,"env"));
                    if (!destinations.add("env:"+env)) throw bad("Duplicate variable destination");
                    item.put("env",env);
                }
                if (ref.has("file")) {
                    String file=file(text(ref,"file"));
                    if (!destinations.add("file:"+file)) throw bad("Duplicate file destination");
                    item.put("file",file);
                }
                direct.add(item);
            }
            payload.put("directSecrets",direct);
        }
        var response=api.select(id,key,payload);
        return result(org,response);
    }

    private MachineSecrets result(String org,JsonNode response) {
        // PATCH/POST may return status or no body. A failed follow-up read must not be
        // mistaken for a failed mutation; the UI explicitly refreshes the GET endpoint.
        return new MachineSecrets(org,response==null || !response.isObject()?mapper.createObjectNode():metadata(response));
    }

    private static List<String> names(JsonNode selection,int max) {
        if (!selection.isArray() || selection.size()>max) throw bad("Invalid secret selection array");
        Set<String> result=new LinkedHashSet<>();
        for (var n:selection) {
            if (!n.isTextual()) throw bad("Secret selections must be names");
            result.add(name(n.asText()));
        }
        return List.copyOf(result);
    }

    private static String file(String input) {
        if (input.isBlank() || input.length()>4096 || input.startsWith("/") || input.startsWith("~")
                || input.contains("\\") || input.indexOf(0)>=0 || input.codePoints().anyMatch(Character::isISOControl))
            throw bad("Use a safe home-relative path");
        for (String part:input.split("/",-1))
            if (part.isBlank() || ".".equals(part) || "..".equals(part)) throw bad("Use a safe home-relative path");
        return input;
    }

    public MachineSecrets refresh(String id) {
        String org=orgForMachine(id),key=key(org);
        return result(org,api.refresh(id,key));
    }

    private JsonNode metadata(JsonNode input) {
        if (input==null || !input.isObject())
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Missing machine Secret metadata");
        return redact(input);
    }

    // GET /machines/{id}/secrets is documented metadata-only. Defense in depth:
    // discard common credential/placeholder fields even if the provider changes its response.
    private JsonNode redact(JsonNode node) {
        if (node.isObject()) {
            var result=mapper.createObjectNode();
            for (var entry:node.properties()) {
                String key=entry.getKey().replaceAll("[^A-Za-z0-9]","").toLowerCase(Locale.ROOT);
                if (!SENSITIVE.contains(key)) result.set(entry.getKey(),redact(entry.getValue()));
            }
            return result;
        }
        if (node.isArray()) {
            var result=mapper.createArrayNode();
            for (var child:node) result.add(redact(child));
            return result;
        }
        return node;
    }
}
