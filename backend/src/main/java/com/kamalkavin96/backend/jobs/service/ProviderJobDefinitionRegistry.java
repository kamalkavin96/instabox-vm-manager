package com.kamalkavin96.backend.jobs.service;

import org.springframework.stereotype.Component;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import java.util.List;
import java.util.HashSet;
import java.util.Set;

/** Registers disabled defaults on first startup. Never creates worker threads. */
@Component
public class ProviderJobDefinitionRegistry {
    private final ProviderJobStore store;
    private final List<ProviderJobDefinition> definitions;
    public ProviderJobDefinitionRegistry(ProviderJobStore store, List<ProviderJobDefinition> definitions) {
        this.store=store;
        this.definitions=List.copyOf(definitions);
        Set<String> ids=new HashSet<>();
        for (var definition : definitions) {
            if (!ids.add(definition.id())) throw new IllegalStateException("Duplicate job definition: "+definition.id());
        }
    }
    @EventListener(ApplicationReadyEvent.class)
    public void register() {
        for (var definition : definitions) store.ensure(definition);
    }
}
