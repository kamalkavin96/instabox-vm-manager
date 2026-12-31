package com.kamalkavin96.backend.instabox.services;

import com.kamalkavin96.backend.instabox.dto.request.machine.InstaboxMachineNoteRequest;
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineNoteEntity;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineNoteRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class InstaboxMachineNoteServiceTest {
    private final InstaboxMachineRepository machines = mock(InstaboxMachineRepository.class);
    private final InstaboxMachineNoteRepository notes = mock(InstaboxMachineNoteRepository.class);
    private final InstaboxMachineNoteService service = new InstaboxMachineNoteService(machines, notes);
    private InstaboxMachineEntity machine;

    @BeforeEach
    void setup() {
        machine = new InstaboxMachineEntity();
        machine.setId(5L);
        machine.setMachineId("vm-1");
        when(machines.findByMachineId("vm-1")).thenReturn(Optional.of(machine));
        when(notes.findById(5L)).thenReturn(Optional.empty());
    }

    @Test void readsEmptyNote() {
        var result = service.get("vm-1");
        assertEquals("", result.notes());
        assertNull(result.revision());
    }

    @Test void savesMultilineText() {
        when(notes.saveAndFlush(any())).thenAnswer(invocation -> {
            InstaboxMachineNoteEntity entity = invocation.getArgument(0);
            ReflectionTestUtils.setField(entity, "revision", 0L);
            return entity;
        });
        var result = service.save("vm-1", new InstaboxMachineNoteRequest("Line 1\n  Line 2\n", null));
        assertEquals("Line 1\n  Line 2\n", result.notes());
        assertEquals(0L, result.revision());
        assertNotNull(result.updatedAt());
    }

    @Test void rejectsStaleRevisionAndAllowsClear() {
        var entity = new InstaboxMachineNoteEntity(machine, "Old", Instant.now());
        ReflectionTestUtils.setField(entity, "revision", 4L);
        when(notes.findById(5L)).thenReturn(Optional.of(entity));
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class,
                () -> service.save("vm-1", new InstaboxMachineNoteRequest("Stale", 3L))).getStatusCode());
        verify(notes, never()).saveAndFlush(any());
        when(notes.saveAndFlush(entity)).thenAnswer(invocation -> {
            ReflectionTestUtils.setField(entity, "revision", 5L);
            return entity;
        });
        assertEquals("", service.save("vm-1", new InstaboxMachineNoteRequest("   ", 4L)).notes());
    }

    @Test void rejectsOversizedNotesAndUnknownMachines() {
        assertEquals(HttpStatus.BAD_REQUEST, assertThrows(ResponseStatusException.class,
                () -> service.save("vm-1", new InstaboxMachineNoteRequest("x".repeat(1_000_001), null))).getStatusCode());
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ResponseStatusException.class,
                () -> service.get("unknown")).getStatusCode());
    }

    @Test void listsOnlyIds() {
        when(notes.findMachineIdsWithNotes()).thenReturn(List.of("vm-1"));
        assertEquals(List.of("vm-1"), service.summary());
    }
}
