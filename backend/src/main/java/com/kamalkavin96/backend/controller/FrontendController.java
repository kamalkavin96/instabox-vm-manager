package com.kamalkavin96.backend.controller;

import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.Locale;

@Controller
public class FrontendController {

    @GetMapping("/")
    public String redirectToFrontend() {
        return "redirect:/app/";
    }

    // Vite normally emits /assets/...; older builds or a nested public base
    // may request /app/assets/... instead. Serve only packaged, public assets.
    @GetMapping("/app/assets/{*assetPath}")
    public ResponseEntity<Resource> appAsset(@PathVariable("assetPath") String assetPath) {
        if (!safeAssetPath(assetPath)) {
            return ResponseEntity.notFound().build();
        }
        return staticAsset("assets" + assetPath);
    }

    @GetMapping("/app/favicon.svg")
    public ResponseEntity<Resource> appFavicon() {
        return staticAsset("favicon.svg");
    }

    @GetMapping("/app/icons.svg")
    public ResponseEntity<Resource> appIcons() {
        return staticAsset("icons.svg");
    }

    private static ResponseEntity<Resource> staticAsset(String path) {
        Resource resource = new ClassPathResource("static/" + path);
        if (!resource.exists() || !resource.isReadable()) {
            return ResponseEntity.notFound().build();
        }
        String filename = path.toLowerCase(Locale.ROOT);
        MediaType type;
        if (filename.endsWith(".js") || filename.endsWith(".mjs")) {
            type = MediaType.parseMediaType("text/javascript");
        } else if (filename.endsWith(".css")) {
            type = MediaType.parseMediaType("text/css");
        } else if (filename.endsWith(".wasm")) {
            type = MediaType.parseMediaType("application/wasm");
        } else {
            type = MediaTypeFactory.getMediaType(resource).orElse(MediaType.APPLICATION_OCTET_STREAM);
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noCache()).contentType(type).body(resource);
    }

    static boolean safeAssetPath(String path) {
        if (path == null || path.length() > 2048 || !path.matches("/[A-Za-z0-9_@+().-]+(?:/[A-Za-z0-9_@+().-]+)*")) {
            return false;
        }
        for (String segment : path.substring(1).split("/")) {
            if (segment.startsWith(".")) {
                return false;
            }
        }
        return true;
    }

    @GetMapping({"/app", "/app/**"})
    public String forwardToFrontend(HttpServletResponse response) {
        // The entry references hashed Vite chunks, so do not cache stale HTML.
        response.setHeader("Cache-Control", "no-store");
        return "forward:/index.html";
    }
}
