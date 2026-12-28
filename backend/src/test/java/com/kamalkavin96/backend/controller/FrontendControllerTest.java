package com.kamalkavin96.backend.controller;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.head;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class FrontendControllerTest {
    private MockMvc mvc;

    @BeforeEach
    void setup() {
        mvc = MockMvcBuilders.standaloneSetup(new FrontendController()).build();
    }

    @Test
    void appJavaScriptIsNotForwardedToHtml() throws Exception {
        mvc.perform(get("/app/assets/__frontend_route_test.js"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/javascript"))
                .andExpect(content().string("export const assetRoutingTest = true;\n"));
        mvc.perform(head("/app/assets/__frontend_route_test.js"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/javascript"));
    }

    @Test
    void appCssHasCorrectMimeType() throws Exception {
        mvc.perform(get("/app/assets/__frontend_route_test.css"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/css"))
                .andExpect(content().string("body { color: inherit; }\n"));
    }

    @Test
    void missingAssetIs404NotSpaHtml() throws Exception {
        mvc.perform(get("/app/assets/missing-chunk-123987.js"))
                .andExpect(status().isNotFound())
                .andExpect(content().string(""));
    }

    @Test
    void deepLinksStillReachSpaWithNoStore() throws Exception {
        mvc.perform(get("/app/instabox/manager"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(forwardedUrl("/index.html"));
        mvc.perform(get("/"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/app/"));
    }

    @Test
    void pathValidationRejectsTraversalAndEncodedOrHiddenPaths() {
        assertTrue(FrontendController.safeAssetPath("/index-abc.js"));
        assertTrue(FrontendController.safeAssetPath("/workers/editor-xyz.js"));
        for (String path : new String[]{"/../index.html", "/nested/../../x", "/.secret", "/%2e%2e/x", "/foo//x", "/", "", "/a\\b"}) {
            assertFalse(FrontendController.safeAssetPath(path), path);
        }
    }
}
