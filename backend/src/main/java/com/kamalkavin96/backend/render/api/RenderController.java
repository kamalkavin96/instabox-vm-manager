package com.kamalkavin96.backend.render.api;

import com.kamalkavin96.backend.render.inventory.*;
import com.kamalkavin96.backend.render.sync.*;
import com.kamalkavin96.backend.render.config.RenderSettings;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/render")
public class RenderController {
    private final RenderInventory inventory;
    private final RenderManagement management;
    private final RenderSyncService sync;
    private final RenderCoordinator coordinator;
    private final RenderSettings settings;
    private final RenderInventoryQuery queries;
    public RenderController(RenderInventory inventory,RenderManagement management,RenderSyncService sync,RenderCoordinator coordinator,RenderSettings settings,RenderInventoryQuery queries){
        this.inventory=inventory;this.management=management;this.sync=sync;this.coordinator=coordinator;this.settings=settings;this.queries=queries;
    }
    public record AccountInput(String apiKey){}
    public record AccountUpdate(Boolean enabled){}
    public record KeyInput(String apiKey,String label){}
    public record Confirmation(String confirmation){}
    public record SyncInput(String scope,UUID targetId){}
    public record MoveInput(UUID environmentId,String confirmation){}
    public record Page(List<RenderResource> content,long totalElements,int page,int size,Map<String,Long> counts){}
    @GetMapping("/status")
    public Map<String,Object> status(){return Map.of("enabled",settings.enabled,"webhooksEnabled",settings.webhookEnabled,"scheduledSync",settings.scheduled);}
    @GetMapping("/accounts") public List<RenderAccount> accounts(){return inventory.accounts();}
    @GetMapping("/accounts/{id}") public RenderAccount account(@PathVariable UUID id){return inventory.account(id);}
    @PostMapping("/accounts")
    public ResponseEntity<RenderAccount> createAccount(@RequestBody AccountInput req){
        var account=coordinator.onboarding(()->inventory.createAccount(null,req.apiKey(),null));
        try{sync.enqueue("ACCOUNT",account.id);}catch(RenderProblem ignored){/* Account is saved; user may request sync again. */}
        return ResponseEntity.status(201).body(account);
    }
    @PatchMapping("/accounts/{id}") public RenderAccount editAccount(@PathVariable UUID id,@RequestBody AccountUpdate req){
        return coordinator.exclusive(()->{var a=inventory.account(id);if(req.enabled()!=null)a.enabled=req.enabled();inventory.saveAccount(a);return a;});
    }
    @DeleteMapping("/accounts/{id}") public Map<String,Boolean> deleteAccount(@PathVariable UUID id,@RequestBody Confirmation req){
        return coordinator.exclusive(()->{if(!inventory.account(id).name.equals(req.confirmation()))throw new RenderProblem(400,"Type the account name to confirm local removal");inventory.deleteAccount(id);return Map.of("removed",true);});
    }
    @GetMapping("/accounts/{id}/credentials") public List<RenderInventory.CredentialView> credentials(@PathVariable UUID id){return inventory.credentialViews(id);}
    @PostMapping("/accounts/{id}/credentials") public List<RenderInventory.CredentialView> addKey(@PathVariable UUID id,@RequestBody KeyInput req){
        return coordinator.onboarding(()->inventory.addCredential(id,req.apiKey(),req.label()));
    }
    @PostMapping("/accounts/{id}/validate") public List<Map<String,String>> validate(@PathVariable UUID id){
        inventory.account(id);var result=new ArrayList<Map<String,String>>();
        for(var c:inventory.credentials(id)){
            try{inventory.validate(inventory.key(c.ownerId));result.add(Map.of("ownerId",c.ownerId,"status","VALID"));}
            catch(RenderProblem e){result.add(Map.of("ownerId",c.ownerId,"status","FAILED","message",e.getReason()));}
        }return result;
    }
    @GetMapping("/resources")
    public Page list(@RequestParam(defaultValue="") String kinds,@RequestParam(required=false) UUID accountId,
                     @RequestParam(required=false) String ownerId,@RequestParam(required=false) String projectId,
                     @RequestParam(required=false) String environmentId,@RequestParam(required=false) String serviceId,
                     @RequestParam(defaultValue="") String search,@RequestParam(defaultValue="") String status,
                     @RequestParam(defaultValue="") String region,@RequestParam(defaultValue="") String type,
                     @RequestParam(defaultValue="") String runtime,@RequestParam(defaultValue="name") String sort,
                     @RequestParam(defaultValue="asc") String direction,@RequestParam(defaultValue="0") int page,
                     @RequestParam(defaultValue="25") int size){
        if(page<0||size<1||size>200||(long)page*size>Integer.MAX_VALUE||search.length()>256)throw new RenderProblem(400,"Invalid pagination");
        Set<String> kindSet=new HashSet<>(Arrays.asList(kinds.split(",")));kindSet.remove("");kindSet.forEach(RenderKind::parse);
        var result=queries.page(new RenderInventoryQuery.Filter(kindSet,accountId,ownerId,projectId,environmentId,serviceId,search,status,region,type,runtime),sort,direction,page,size);
        return new Page(result.content(),result.total(),page,size,result.counts());
    }
    @GetMapping("/options") public List<RenderInventoryQuery.Option> options(){return queries.options();}
    @GetMapping("/resources/{id}") public RenderResource resource(@PathVariable UUID id){return inventory.resource(id);}
    public record AliasInput(String aliasName){}
    @PatchMapping("/resources/{id}/alias") public RenderResource alias(@PathVariable UUID id,@RequestBody AliasInput input){
        return coordinator.workspace(inventory.resource(id).ownerId,()->{var r=inventory.resource(id);
            if(!Set.of("SERVICE","POSTGRES","KEY_VALUE","WORKFLOW").contains(r.kind))throw new RenderProblem(400,"Alias is supported for services and databases");
            String alias=input.aliasName()==null?"":input.aliasName().trim();
            if(alias.length()>160)throw new RenderProblem(400,"Alias must be at most 160 characters");
            r.aliasName=alias.isBlank()?null:alias;inventory.saveResource(r);return r;});
    }
    @PostMapping("/resources/{id}/children") public ResponseEntity<RenderManagement.Result> create(@PathVariable UUID id,@RequestBody RenderManagement.ChildCreate body){var result=management.createChild(id,body);try{sync.enqueue("RESOURCE",id);}catch(RenderProblem ignored){}return ResponseEntity.status(201).body(result);}
    @PatchMapping("/resources/{id}") public RenderManagement.Result update(@PathVariable UUID id,@RequestBody RenderManagement.Change body){return management.update(id,body);}
    @DeleteMapping("/resources/{id}") public RenderManagement.Result delete(@PathVariable UUID id,@RequestBody Confirmation body){return management.delete(id,body.confirmation());}
    @PostMapping("/resources/{id}/forget") public Map<String,Boolean> forget(@PathVariable UUID id,@RequestBody Confirmation body){
        return coordinator.exclusive(()->{var r=inventory.resource(id);if(!r.name.equals(body.confirmation()))throw new RenderProblem(400,"Confirmation does not match resource name");
            if(r.kind.equals("WORKSPACE"))inventory.disconnect(r.ownerId);else{if(!r.syncStatus.equals("UNAVAILABLE"))throw new RenderProblem(409,"Only unavailable records can be removed locally");inventory.deleteLocal(r);}return Map.of("removed",true);});
    }
    @PostMapping("/resources/{id}/move") public RenderManagement.Result move(@PathVariable UUID id,@RequestBody MoveInput body){return management.move(id,body.environmentId(),body.confirmation());}
    @GetMapping("/resources/{id}/operations") public List<RenderOperations.Operation> operations(@PathVariable UUID id){return RenderOperations.forResource(inventory.resource(id));}
    @PostMapping("/resources/{id}/operations/{operationId}") public tools.jackson.databind.JsonNode execute(@PathVariable UUID id,@PathVariable String operationId,@RequestBody RenderManagement.Execute body){return management.execute(id,operationId,body);}
    @PostMapping("/sync") public ResponseEntity<RenderSyncRun> sync(@RequestBody SyncInput input){return ResponseEntity.accepted().body(sync.enqueue(input.scope(),input.targetId()));}
    @PostMapping("/accounts/{id}/sync") public ResponseEntity<RenderSyncRun> accountSync(@PathVariable UUID id){return ResponseEntity.accepted().body(sync.enqueue("ACCOUNT",id));}
    @PostMapping("/accounts/sync") public ResponseEntity<RenderSyncRun> syncAll(){return ResponseEntity.accepted().body(sync.enqueue("ALL",null));}
    @PostMapping("/resources/{id}/sync") public ResponseEntity<RenderSyncRun> resourceSync(@PathVariable UUID id){return ResponseEntity.accepted().body(sync.enqueue("RESOURCE",id));}
    @GetMapping("/sync-runs") public List<RenderSyncRun> runs(@RequestParam(required=false) UUID targetId){return sync.history(targetId);}
    @DeleteMapping("/sync-runs") public Map<String,Integer> clearRuns(@RequestParam(required=false) UUID targetId){return Map.of("deleted",sync.clear(targetId));}
    @GetMapping("/sync-runs/{id}") public RenderSyncRun run(@PathVariable UUID id){return sync.get(id);}
    @GetMapping("/activity") public List<RenderActivity> activity(){return management.activity();}
}
