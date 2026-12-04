package com.kamalkavin96.backend.controller.realtime;

import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.kamalkavin96.backend.realtime.PortUpdateSseBroadcaster;

@RestController
@RequestMapping("/api/events")
@RequiredArgsConstructor
public class PortEventsController {

    private final PortUpdateSseBroadcaster broadcaster;

    @GetMapping(value = "/ports/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamPortUpdates() {
        return broadcaster.subscribe();
    }
}