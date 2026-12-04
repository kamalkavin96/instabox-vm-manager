package com.kamalkavin96.backend.messaging.handlers;

import com.fasterxml.jackson.databind.JsonNode;
import com.kamalkavin96.backend.job.MachinePortSync;
import com.kamalkavin96.backend.messaging.EventEnvelope;
import com.kamalkavin96.backend.messaging.EventHandler;
import com.kamalkavin96.backend.realtime.PortUpdateSseBroadcaster;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor 
public class PortRenamedHandler implements EventHandler {

    private final MachinePortSync machinePortSync;
    private final PortUpdateSseBroadcaster portUpdateSseBroadcaster;

    @Override
    public String topic() {
        return "instabox.events";
    }

    @Override
    public String eventType() {
        return "PORT_RENAMED";
    }

    @Override
    public void handle(EventEnvelope<JsonNode> event) {
        JsonNode payload = event.payload();
        String machineId = payload.path("machineId").asText();
        int portNumber = payload.path("portNumber").asInt();
        boolean rotateToken = payload.path("rotateToken").asBoolean(false);

        // Conditional logic based on message properties
        if (rotateToken) {
            log.info("Rotating token for machine={} port={}", machineId, portNumber);
        }
        
        machinePortSync.syncPorts(machineId);
        log.info("Sync Machines Ports completed");

        portUpdateSseBroadcaster.publishPortUpdate();
        log.info("Event Publish completed");
        log.info("Processed PORT_RENAMED eventId={} for machine={} port={}",event.eventId(), machineId, portNumber);
    }
}