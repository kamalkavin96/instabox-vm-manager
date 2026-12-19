package com.kamalkavin96.backend.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class FrontendController {

    @GetMapping("/")
    public String redirectToFrontend() {

        return "redirect:/app/";
    }

    @GetMapping({
            "/app",
            "/app/**"
    })
    public String forwardToFrontend() {

        return "forward:/index.html";
    }
}