package com.kamalkavin96.backend.render.webhook;
import java.util.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import com.kamalkavin96.backend.render.inventory.RenderWebhookInbox;
import com.kamalkavin96.backend.render.api.RenderProblem;
import jakarta.servlet.http.HttpServletRequest;
@RestController
@RequestMapping("/api/v1/render")
public class RenderWebhookController {
    private final RenderWebhookService service;
    public RenderWebhookController(RenderWebhookService service){this.service=service;}
    public record Secret(String signingSecret){}
    @GetMapping("/workspaces/{owner}/webhook-receiver") public Map<String,Object> status(@PathVariable String owner){return service.status(owner);}
    @PutMapping("/workspaces/{owner}/webhook-receiver") public Map<String,Object> configure(@PathVariable String owner,@RequestBody Secret secret){return service.configure(owner,secret.signingSecret());}
    @GetMapping("/workspaces/{owner}/webhook-events") public List<RenderWebhookInbox> events(@PathVariable String owner){return service.events(owner);}
    @PostMapping("/webhook-receiver/{owner}") public ResponseEntity<Void> receive(@PathVariable String owner,
      @RequestHeader("webhook-id") String id,@RequestHeader("webhook-timestamp") String stamp,@RequestHeader("webhook-signature") String signature,HttpServletRequest request)throws java.io.IOException{
      byte[] body=request.getInputStream().readNBytes(65537);if(body.length>65536)throw new RenderProblem(413,"Webhook body too large");
      service.receive(owner,id,stamp,signature,body);return ResponseEntity.accepted().build();
    }
}
