package com.kamalkavin96.backend.instabox.services;

import com.kamalkavin96.backend.instabox.dto.request.machine.InstaboxMachineNoteRequest;
import com.kamalkavin96.backend.instabox.dto.response.machine.InstaboxMachineNoteResponse;
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxMachineNoteEntity;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineNoteRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class InstaboxMachineNoteService {
    public static final int MAX_LENGTH = 1_000_000;
    private final InstaboxMachineRepository machines;
    private final InstaboxMachineNoteRepository notes;

    @Transactional(readOnly = true)
    public List<String> summary() {
        return notes.findMachineIdsWithNotes();
    }

    @Transactional(readOnly = true)
    public InstaboxMachineNoteResponse get(String machineId) {
        var machine = requireMachine(machineId);
        return notes.findById(machine.getId()).map(note -> response(machineId, note))
                .orElseGet(() -> new InstaboxMachineNoteResponse(machineId, "", null, null));
    }

    @Transactional
    public InstaboxMachineNoteResponse save(String machineId, InstaboxMachineNoteRequest request) {
        if (request == null || request.notes() == null || request.notes().length() > MAX_LENGTH
                || request.notes().indexOf(0) >= 0
                || !StandardCharsets.UTF_8.newEncoder().canEncode(request.notes())
                || (request.expectedRevision() != null && request.expectedRevision() < 0)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid notes or revision");
        }
        var machine = requireMachine(machineId);
        var existing = notes.findById(machine.getId()).orElse(null);
        if (!Objects.equals(existing == null ? null : existing.getRevision(), request.expectedRevision())) {
            throw conflict();
        }
        String text = request.notes().isBlank() ? "" : request.notes();
        try {
            if (existing == null) {
                existing = new InstaboxMachineNoteEntity(machine, text, Instant.now());
            } else if (existing.getNoteText().equals(text)) {
                return response(machineId, existing);
            } else {
                existing.update(text, Instant.now());
            }
            return response(machineId, notes.saveAndFlush(existing));
        } catch (OptimisticLockingFailureException | DataIntegrityViolationException e) {
            // Concurrent edits/first inserts or inventory removal: reload rather than overwrite.
            throw conflict();
        }
    }

    private InstaboxMachineEntity requireMachine(String machineId) {
        return machines.findByMachineId(machineId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Machine not found"));
    }

    private static InstaboxMachineNoteResponse response(String machineId, InstaboxMachineNoteEntity note) {
        return new InstaboxMachineNoteResponse(machineId, note.getNoteText(), note.getRevision(), note.getUpdatedAt());
    }

    private static ResponseStatusException conflict() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "Notes changed. Reload the latest notes before saving.");
    }
}
