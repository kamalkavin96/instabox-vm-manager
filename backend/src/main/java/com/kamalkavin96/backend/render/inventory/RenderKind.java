package com.kamalkavin96.backend.render.inventory;
import java.util.*;
import com.kamalkavin96.backend.render.api.RenderProblem;
public enum RenderKind {
    WORKSPACE("/owners"),PROJECT("/projects"),ENVIRONMENT("/environments"),
    SERVICE("/services"),POSTGRES("/postgres"),KEY_VALUE("/key-value"),
    DISK("/disks"),ENV_GROUP("/env-groups"),REGISTRY("/registrycredentials"),
    BLUEPRINT("/blueprints"),WEBHOOK("/webhooks"),WORKFLOW("/workflows");
    public final String path;
    RenderKind(String path){this.path=path;}
    public static RenderKind parse(String value){try{return valueOf(value);}catch(Exception e){throw new RenderProblem(400,"Unknown Render resource type");}}
    public boolean compute(){return this==SERVICE||this==POSTGRES||this==KEY_VALUE||this==WORKFLOW;}
    public static final List<RenderKind> WORKSPACE_RESOURCES=List.of(SERVICE,POSTGRES,KEY_VALUE,DISK,ENV_GROUP,REGISTRY,BLUEPRINT,WEBHOOK,WORKFLOW);
}
