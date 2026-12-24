package com.kamalkavin96.backend.azure.api;

import com.kamalkavin96.backend.azure.service.*;
import com.kamalkavin96.backend.azure.inventory.AzureTask;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
import jakarta.servlet.http.HttpServletResponse;
import java.util.*;

@RestController
@RequestMapping("/api/v1/azure")
public class AzureController {
    private final AzureInventory inv;
    private final AzureTasks tasks;
    private final AzureActions actions;
    private final boolean enabled;
    public AzureController(AzureInventory inv,AzureTasks tasks,AzureActions actions,@Value("${azure.manager.enabled:false}") boolean enabled){this.inv=inv;this.tasks=tasks;this.actions=actions;this.enabled=enabled;}
    @ModelAttribute void guard(HttpServletResponse response){response.setHeader("Cache-Control","no-store");if(!enabled)throw new AzureProblem(503,"Azure management is disabled. Set AZURE_MANAGER_ENABLED=true on your trusted backend.");}
    record AccountUpdate(String name,String clientSecret){}
    record Confirm(String confirm){}
    record SyncInput(UUID accountId,UUID nodeId){}
    @GetMapping("/accounts") List<AzureInventory.AccountView> accounts(){return inv.accounts.findAllByOrderByNameAsc().stream().map(inv::view).toList();}
    @PostMapping("/accounts") @ResponseStatus(HttpStatus.CREATED) AzureInventory.AccountView create(@RequestBody AzureInventory.AccountInput input){return inv.create(input);}
    @GetMapping("/accounts/{id}") AzureInventory.AccountView account(@PathVariable("id") UUID id){return inv.view(inv.account(id));}
    @PatchMapping("/accounts/{id}") AzureInventory.AccountView edit(@PathVariable("id") UUID id,@RequestBody AccountUpdate input){return inv.update(id,input.name(),input.clientSecret());}
    @PostMapping("/accounts/{id}/verify") AzureInventory.AccountView verify(@PathVariable("id") UUID id){inv.verify(id);return inv.view(inv.account(id));}
    @DeleteMapping("/accounts/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void unlink(@PathVariable("id") UUID id,@RequestBody Confirm input){inv.unlink(id,input.confirm());}
    @GetMapping("/nodes") AzureInventory.PageView nodes(@RequestParam(name="accountId",required=false) UUID accountId,@RequestParam(name="parentId",required=false) UUID parentId,@RequestParam(name="groupId",required=false) UUID groupId,@RequestParam(name="subscriptionId",required=false) String subscriptionId,@RequestParam(name="kind",required=false) String kind,@RequestParam(name="category",required=false) String category,@RequestParam(name="search",required=false) String search,@RequestParam(name="includeMissing",defaultValue="false") boolean includeMissing,@RequestParam(name="page",defaultValue="0") int page,@RequestParam(name="size",defaultValue="30") int size){return inv.list(accountId,parentId,groupId,subscriptionId,kind,category,search,includeMissing,page,size);}
    @GetMapping("/nodes/{id}") Map<String,Object> node(@PathVariable("id") UUID id){var n=inv.node(id);return Map.of("node",inv.view(n),"detail",inv.api.json.readTree(n.detail));}
    @GetMapping("/nodes/{id}/operations") List<AzureActions.Operation> operations(@PathVariable("id") UUID id){return actions.operations(inv.node(id));}
    @PostMapping("/nodes/{id}/actions") AzureActions.Result action(@PathVariable("id") UUID id,@RequestBody AzureActions.Input input){return actions.execute(id,input);}
    @PostMapping("/sync") @ResponseStatus(HttpStatus.ACCEPTED) AzureTask sync(@RequestBody(required=false) SyncInput input){return tasks.start(input==null?null:input.accountId(),input==null?null:input.nodeId());}
    @GetMapping("/tasks") List<AzureTask> tasks(){return inv.tasks.findTop100ByOrderByStartedAtDesc();}
    @GetMapping("/tasks/{id}") AzureTask task(@PathVariable("id") UUID id){return tasks.task(id);}
    @GetMapping("/tasks/{id}/result") Object result(@PathVariable("id") UUID id){return tasks.result(id);}
}
