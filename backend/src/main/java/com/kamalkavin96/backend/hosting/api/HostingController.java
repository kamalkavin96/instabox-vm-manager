package com.kamalkavin96.backend.hosting.api;

import com.kamalkavin96.backend.hosting.client.ProviderAdapter;
import com.kamalkavin96.backend.hosting.inventory.*;
import com.kamalkavin96.backend.hosting.sync.HostingSyncService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import java.util.*;

@RestController
@RequestMapping("/api/v1/{provider:amplify|koyeb}")
public class HostingController {
    private final HostingInventory inv;
    private final HostingSyncService sync;
    private final boolean enabled;
    public HostingController(HostingInventory inv,HostingSyncService sync,@Value("${hosting.management.enabled:false}") boolean enabled){this.inv=inv;this.sync=sync;this.enabled=enabled;}
    @ModelAttribute void guard(HttpServletResponse response){response.setHeader("Cache-Control","no-store");if(!enabled)throw new HostingProblem(503,"Hosting management is disabled. Enable HOSTING_MANAGEMENT_ENABLED on a trusted backend.");}
    record NameInput(String name){}
    record TokenInput(String token){}
    record ConfirmInput(String confirm){}
    record SyncInput(UUID accountId,UUID scopeId){}
    record ActionInput(String action,Map<String,Object> body,String confirm){}
    record ActionResult(Object result,UUID syncRunId,String message){}
    @GetMapping("/accounts") List<HostingInventory.AccountView> accounts(@PathVariable("provider") String p){return inv.accounts.findByProviderOrderByNameAsc(p).stream().map(inv::view).toList();}
    @PostMapping("/accounts") @ResponseStatus(HttpStatus.CREATED) HostingInventory.AccountView create(@PathVariable("provider") String p,@RequestBody HostingInventory.AccountInput input){return inv.create(p,input);}
    @GetMapping("/accounts/{id}") HostingInventory.AccountView account(@PathVariable("provider") String p,@PathVariable("id") UUID id){return inv.view(inv.account(p,id));}
    @PatchMapping("/accounts/{id}") HostingInventory.AccountView rename(@PathVariable("provider") String p,@PathVariable("id") UUID id,@RequestBody NameInput input){return inv.rename(p,id,input.name());}
    @DeleteMapping("/accounts/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void unlink(@PathVariable("provider") String p,@PathVariable("id") UUID id,@RequestBody ConfirmInput input){
        if(!inv.account(p,id).name.equals(input.confirm()))throw new HostingProblem(400,"Type the account name to confirm local removal.");inv.unlinkAccount(p,id);
    }
    @GetMapping("/scopes") List<HostingInventory.ScopeView> scopes(@PathVariable("provider") String p,@RequestParam(name="accountId",required=false) UUID id){
        if(id!=null){inv.account(p,id);return inv.scopes.findByAccountIdOrderByNameAsc(id).stream().map(inv::view).toList();}
        return inv.accounts.findByProviderOrderByNameAsc(p).stream().flatMap(a->inv.scopes.findByAccountIdOrderByNameAsc(a.id).stream()).map(inv::view).toList();
    }
    @PostMapping("/accounts/{id}/scopes") @ResponseStatus(HttpStatus.CREATED) HostingInventory.ScopeView connect(@PathVariable("provider") String p,@PathVariable("id") UUID id,@RequestBody HostingInventory.ScopeInput input){return inv.addScope(p,id,input);}
    @GetMapping("/scopes/{id}") HostingInventory.ScopeView scope(@PathVariable("provider") String p,@PathVariable("id") UUID id){return inv.view(inv.scope(p,id));}
    @PutMapping("/scopes/{id}/credential") HostingInventory.ScopeView rotate(@PathVariable("provider") String p,@PathVariable("id") UUID id,@RequestBody TokenInput input){return inv.rotate(p,id,input.token());}
    @DeleteMapping("/scopes/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void unlinkScope(@PathVariable("provider") String p,@PathVariable("id") UUID id,@RequestBody ConfirmInput input){
        if(!inv.scope(p,id).name.equals(input.confirm()))throw new HostingProblem(400,"Type the scope name to confirm local removal.");inv.unlinkScope(p,id);
    }
    @PostMapping("/organizations/discover") Object discover(@PathVariable("provider") String p,@RequestBody TokenInput input){
        if(!p.equals("koyeb"))throw new HostingProblem(404,"Not supported for Amplify.");return inv.discoverKoyeb(input.token());
    }
    @GetMapping("/resources") HostingInventory.ResourcePage resources(@PathVariable("provider") String p,@RequestParam(name="accountId",required=false) UUID accountId,@RequestParam(name="scopeId",required=false) UUID scopeId,@RequestParam(name="parentId",required=false) UUID parentId,@RequestParam(name="kind",required=false) String kind,@RequestParam(name="search",required=false) String search,@RequestParam(name="page",defaultValue="0") int page,@RequestParam(name="size",defaultValue="30") int size){return inv.list(p,accountId,scopeId,parentId,kind,search,page,size);}
    @GetMapping("/resources/{id}") Map<String,Object> resource(@PathVariable("provider") String p,@PathVariable("id") UUID id){var r=inv.resource(p,id);return Map.of("resource",inv.view(r),"detail",new tools.jackson.databind.ObjectMapper().readTree(r.detail));}
    @GetMapping("/scopes/{id}/operations") List<ProviderAdapter.Operation> scopeOps(@PathVariable("provider") String p,@PathVariable("id") UUID id){inv.scope(p,id);return inv.adapter(p).operations("scope");}
    @GetMapping("/resources/{id}/operations") List<ProviderAdapter.Operation> operations(@PathVariable("provider") String p,@PathVariable("id") UUID id){return inv.adapter(p).operations(inv.resource(p,id).kind);}
    @PostMapping("/scopes/{id}/actions") ActionResult scopeAction(@PathVariable("provider") String p,@PathVariable("id") UUID id,@RequestBody ActionInput input){return execute(p,inv.scope(p,id),null,input);}
    @PostMapping("/resources/{id}/actions") ActionResult resourceAction(@PathVariable("provider") String p,@PathVariable("id") UUID id,@RequestBody ActionInput input){var r=inv.resource(p,id);return execute(p,inv.scope(p,r.scopeId),r,input);}
    private ActionResult execute(String p,HostingScope initial,HostingResource initialResource,ActionInput input){
        if(input.action()==null||input.action().isBlank())throw new HostingProblem(400,"Action is required.");
        var l=inv.lock(initial.accountId);
        if(!l.tryLock())throw new HostingProblem(409,"This account is synchronizing or busy. Try again when it finishes.");
        try{
            var scope=inv.scope(p,initial.id);var account=inv.account(p,scope.accountId);
            var r=initialResource==null?null:inv.resource(p,initialResource.id);
            if(r!=null&&!r.scopeId.equals(scope.id))throw new HostingProblem(409,"Resource scope changed. Synchronize again.");
            var op=inv.adapter(p).operations(r==null?"scope":r.kind).stream().filter(o->o.id().equals(input.action())).findFirst().orElseThrow(()->new HostingProblem(400,"Unsupported operation."));
            String expected=r==null?scope.name:r.name;
            if(op.destructive()&&!expected.equals(input.confirm()))throw new HostingProblem(400,"Type the resource name to confirm.");
            var body=input.body()==null?Map.<String,Object>of():input.body();
            Object result=inv.adapter(p).execute(account,scope,r,op.id(),body,id->{if(r==null)throw new HostingProblem(400,"Scope has no resource parent.");return inv.parent(r,id);});
            boolean readOnly=Set.of("list-tags","live-detail","job-detail","webhook-detail","access-logs","artifacts","artifact-url","logs","metrics","get-scale","catalog-regions","catalog-instances","prepare-upload").contains(op.id());
            if(readOnly)return new ActionResult(result,null,"Provider response received.");
            try{return new ActionResult(result,sync.start(p,scope.accountId,scope.id).id,"Provider accepted the request. Synchronization queued.");}
            catch(RuntimeException ex){return new ActionResult(result,null,"Provider accepted the request. Sync manually if the inventory does not update.");}
        }finally{l.unlock();}
    }
    @PostMapping("/sync") @ResponseStatus(HttpStatus.ACCEPTED) HostingRun doSync(@PathVariable("provider") String p,@RequestBody(required=false) SyncInput input){return sync.start(p,input==null?null:input.accountId(),input==null?null:input.scopeId());}
    @GetMapping("/sync-runs") List<HostingRun> runs(@PathVariable("provider") String p){return inv.runs.findTop50ByProviderOrderByStartedAtDesc(p);}
    @GetMapping("/sync-runs/{id}") HostingRun run(@PathVariable("provider") String p,@PathVariable("id") UUID id){return inv.runs.findById(id).filter(r->r.provider.equals(p)).orElseThrow(()->new HostingProblem(404,"Sync run not found."));}
}
