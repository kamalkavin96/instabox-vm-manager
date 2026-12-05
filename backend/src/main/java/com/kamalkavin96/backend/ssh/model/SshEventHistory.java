package com.kamalkavin96.backend.ssh.model;

import com.kamalkavin96.backend.ssh.dto.response.SshEventDto;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;

public final class SshEventHistory {

    private final int capacity;

    private final Deque<SshEventDto> events =
            new ArrayDeque<>();

    public SshEventHistory(int capacity) {

        if (capacity < 1) {
            throw new IllegalArgumentException(
                    "Event capacity must be positive"
            );
        }

        this.capacity = capacity;
    }

    public synchronized void add(
            String type,
            String message) {

        while (events.size() >= capacity) {
            events.removeFirst();
        }

        events.addLast(
                new SshEventDto(
                        Instant.now(),
                        type,
                        message
                )
        );
    }

    public synchronized List<SshEventDto> snapshot() {
        return List.copyOf(events);
    }
}