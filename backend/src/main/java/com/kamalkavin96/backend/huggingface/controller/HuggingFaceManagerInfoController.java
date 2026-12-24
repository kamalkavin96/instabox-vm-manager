package com.kamalkavin96.backend.huggingface.controller;

import com.kamalkavin96.backend.huggingface.services.HuggingFaceManagerInfoService;
import com.kamalkavin96.backend.huggingface.services.HuggingFaceManagerInfoService.ManagerInfo;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/huggingface/manager-info")
public class HuggingFaceManagerInfoController {
    private final HuggingFaceManagerInfoService service;

    public HuggingFaceManagerInfoController(HuggingFaceManagerInfoService service) {
        this.service = service;
    }

    @PutMapping("/{kind}/{accountId}/{owner}/{name}")
    public ResponseEntity<ManagerInfo> update(@PathVariable String kind, @PathVariable String accountId,
            @PathVariable String owner, @PathVariable String name, @RequestBody ManagerInfo input) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(service.update(kind, accountId, owner, name, input));
    }
}
