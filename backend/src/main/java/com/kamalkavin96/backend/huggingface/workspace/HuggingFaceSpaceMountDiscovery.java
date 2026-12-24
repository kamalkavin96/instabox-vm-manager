package com.kamalkavin96.backend.huggingface.workspace;

import com.kamalkavin96.backend.huggingface.client.HuggingFaceSpaceApiClient;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import java.util.*;
import static com.kamalkavin96.backend.huggingface.client.HuggingFaceBucketApiClient.normalizeBucketPath;
import static com.kamalkavin96.backend.huggingface.workspace.HuggingFaceWorkspaceSdk.error;

@Component
public class HuggingFaceSpaceMountDiscovery {
    public record Mount(String bucketId,String mountPath,String root,boolean readOnly,boolean available,String reason) {}
    private final HuggingFaceSpaceApiClient api;
    public HuggingFaceSpaceMountDiscovery(HuggingFaceSpaceApiClient api){this.api=api;}

    public List<Mount> discover(String token,String owner,String name){
        // Runtime is authoritative. Some responses expose storage only on the Space info.
        JsonNode runtime=null,details=null; RuntimeException runtimeError=null,detailsError=null;
        try {runtime=api.getSpaceRuntimeDetails(token,owner,name);}
        catch(RuntimeException ex){runtimeError=ex;}
        List<Mount> result=parse(runtime,false);
        if(!result.isEmpty())return result;
        try{ details=api.getSpaceDetailsWithRuntime(token,owner,name);}
        catch(RuntimeException ex){detailsError=ex;}
        result=parse(details,false);
        if(!result.isEmpty())return result;
        JsonNode full=null;
        try{full=api.getSpaceDetails(token,owner,name);}
        catch(RuntimeException ignored){/* Expanded details and runtime remain usable. */}
        result=parse(full,false);
        if(!result.isEmpty())return result;
        // Newer gateways may expose a dedicated volumes resource. Only accept recognizable
        // response shapes; not all deployments support GET on this path.
        try{
            JsonNode extra=api.getSpaceVolumes(token,owner,name);
            List<Mount> extraMounts=parse(extra,true);
            if(!extraMounts.isEmpty())return extraMounts;
            if(volumeArray(extra,true)!=null)return List.of();
        }catch(RuntimeException ex){
            // A valid explicit empty list from runtime/info is sufficient.
            if(!knownRuntime(runtime)&&volumeArray(details,false)==null&&volumeArray(full,false)==null){
                if(runtimeError!=null)throw runtimeError;
                if(detailsError!=null)throw detailsError;
                throw ex;
            }
        }
        if(knownRuntime(runtime)||volumeArray(details,false)!=null||volumeArray(full,false)!=null)return List.of();
        if(runtimeError!=null)throw runtimeError;
        if(detailsError!=null)throw detailsError;
        throw error(502,"Space API did not expose its volume list. Check the Hugging Face token permissions and attached storage configuration.");
    }
    private static boolean knownRuntime(JsonNode runtime){
        return volumeArray(runtime,false)!=null||(runtime!=null&&runtime.isObject()&&runtime.path("stage").isString()
                &&(runtime.path("volumes").isNull()||runtime.path("volumes").isMissingNode()));
    }
    static JsonNode volumeArray(JsonNode root,boolean direct){
        if(root==null||root.isNull()||root.isMissingNode())return null;
        if(direct&&root.isArray())return root;
        for(JsonNode n:List.of(root.path("volumes"), root.path("runtime").path("volumes"),
                root.path("storage").path("volumes"),root.path("runtime").path("storage").path("volumes"),
                root.path("data").path("volumes"),root.path("attachedVolumes"),root.path("storage"))){
            if(n.isArray())return n;
        }
        return null;
    }
    private static String string(JsonNode node,String... names){
        for(String key:names){JsonNode n=node.path(key);if(n.isString()&&!n.asText().isBlank())return n.asText();}
        return "";
    }
    static List<Mount> parse(JsonNode raw,boolean direct){
        var volumes=volumeArray(raw,direct);if(volumes==null)return List.of();
        Map<String,Mount> mounts=new LinkedHashMap<>();
        for(JsonNode v:volumes){
            JsonNode sourceNode=v.path("source");
            String source=sourceNode.isString()?sourceNode.asText():string(sourceNode,"id","repoId","bucketId","name");
            if(sourceNode.isObject()&&!source.contains("/")){
                String namespace=string(sourceNode,"namespace","owner");
                if(!namespace.isBlank()&&!source.isBlank())source=namespace+"/"+source;
            }
            if(source.isBlank())source=string(v,"bucketId","bucket","repoId");
            String type=string(v,"type","sourceType");
            if(type.isBlank())type=string(sourceNode,"type");
            boolean bucketUri=source.startsWith("hf://buckets/")||source.startsWith("https://huggingface.co/buckets/");
            if(!type.equalsIgnoreCase("bucket")&&!(type.isBlank()&&bucketUri))continue;
            if(bucketUri)source=source.replaceFirst("^(hf://buckets/|https://huggingface\\.co/buckets/)","");
            String mount=string(v,"mountPath","mount_path","mount");
            String root=string(v,"path","subpath","subPath");
            if(root.isBlank())root=string(sourceNode,"path","subPath");
            if(bucketUri){
                String[] parts=source.split("/",3);
                if(parts.length==3){source=parts[0]+"/"+parts[1];if(root.isBlank())root=parts[2];}
            }
            JsonNode ro=v.hasNonNull("readOnly")?v.path("readOnly"):v.path("read_only");
            boolean readOnly=ro.isBoolean()?ro.asBoolean():!ro.isNull()&&!ro.isMissingNode()&&!"false".equalsIgnoreCase(ro.asText(""));
            boolean available=source.matches("[A-Za-z0-9][A-Za-z0-9_.-]*/[A-Za-z0-9][A-Za-z0-9_.-]*")
                    &&mount.startsWith("/")&&!mount.isBlank();
            String reason=available?"":"Bucket source is hidden or invalid for this token";
            try{root=normalizeBucketPath(root.replaceAll("^/+|/+$",""),true);}
            catch(RuntimeException ex){available=false;reason="Invalid mounted bucket prefix";}
            Mount m=new Mount(available?source:"",mount,available?root:"",readOnly||!available,available,reason);
            String id=mount.isBlank()?"#"+mounts.size():mount;
            Mount old=mounts.putIfAbsent(id,m);
            if(old!=null&&!old.equals(m))mounts.put(id,new Mount("",mount,"",true,false,"Conflicting mount information"));
        }
        return List.copyOf(mounts.values());
    }
}
