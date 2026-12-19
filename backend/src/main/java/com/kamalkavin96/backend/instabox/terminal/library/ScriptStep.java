package com.kamalkavin96.backend.instabox.terminal.library;

import jakarta.persistence.*;

@Embeddable
public class ScriptStep {
    @Column(nullable = false, length = 120)
    String title;
    @Column(nullable = false, columnDefinition = "text")
    String script;

    protected ScriptStep() {
    }

    ScriptStep(String title, String script) {
        this.title = title;
        this.script = script;
    }
}
