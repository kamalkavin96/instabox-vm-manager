package com.kamalkavin96.backend.vercel.api;

import com.kamalkavin96.backend.vercel.inventory.*;
import com.kamalkavin96.backend.vercel.sync.VercelSyncService;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/v1/vercel")
public class VercelController {
    private final VercelInventory inventory;
    private final VercelManagement management;
    private final VercelSyncService sync;
    public VercelController(VercelInventory inventory,VercelManagement management,VercelSyncService sync){
        this.inventory=inventory;this.management=management;this.sync=sync;
    }
    public record CredentialInput(String token){}
    public record Confirmation(String confirmation){}
    @GetMapping("/accounts") public List<VercelAccount> accounts(){return inventory.accounts();}
    @GetMapping("/accounts/{id}") public VercelAccount account(@PathVariable UUID id){return inventory.account(id);}
    @PostMapping("/accounts") public VercelAccount connect(@RequestBody CredentialInput input){return management.connect(null,input.token());}
    @PutMapping("/accounts/{id}/credential") public VercelAccount credential(@PathVariable UUID id,@RequestBody CredentialInput input){return management.connect(id,input.token());}
    @DeleteMapping("/accounts/{id}") public VercelManagement.Result disconnect(@PathVariable UUID id,@RequestBody Confirmation input){return management.disconnect(id,input.confirmation());}
    @PatchMapping("/accounts/{id}") public VercelAccount updateAccount(@PathVariable UUID id,@RequestBody VercelManagement.AccountUpdate req){return management.updateAccount(id,req);}
    @GetMapping("/resources")
    public VercelInventory.InventoryPage list(@RequestParam(required=false) VercelKind kind,
          @RequestParam(required=false) UUID accountId,@RequestParam(required=false) UUID parentId,
          @RequestParam(defaultValue="") String search,@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="25") int size){
        return inventory.list(kind,accountId,parentId,search,page,size);
    }
    @GetMapping("/summary") public VercelInventory.Summary summary(@RequestParam(required=false) UUID accountId,@RequestParam(required=false) UUID parentId){return inventory.summary(accountId,parentId);}
    @GetMapping("/resources/{id}") public VercelResource resource(@PathVariable UUID id){return inventory.resource(id);}
    @PostMapping("/resources") public VercelManagement.Result create(@RequestBody VercelManagement.Create input){return management.create(input);}
    @PatchMapping("/resources/{id}") public VercelManagement.Result update(@PathVariable UUID id,@RequestBody VercelManagement.Change input){return management.update(id,input);}
    @DeleteMapping("/resources/{id}") public VercelManagement.Result delete(@PathVariable UUID id,@RequestBody Confirmation input){return management.delete(id,input.confirmation());}
    @PostMapping("/resources/{id}/actions") public VercelManagement.Result action(@PathVariable UUID id,@RequestBody VercelManagement.Action input){return management.action(id,input);}
    @GetMapping("/resources/{id}/events") public List<Map<String,String>> events(@PathVariable UUID id){return management.events(id);}
    @PostMapping("/sync") public VercelSyncRun syncAll(){return sync.start(null,null);}
    @PostMapping("/accounts/{id}/sync") public VercelSyncRun syncAccount(@PathVariable UUID id){return sync.start(id,null);}
    @PostMapping("/resources/{id}/sync") public VercelSyncRun syncResource(@PathVariable UUID id){return sync.start(null,id);}
    @GetMapping("/sync-runs") public List<VercelSyncRun> history(@RequestParam(required=false) UUID targetId){return sync.history(targetId);}
    @GetMapping("/sync-state") public Map<String,Boolean> state(){return Map.of("busy",sync.busy());}
}
