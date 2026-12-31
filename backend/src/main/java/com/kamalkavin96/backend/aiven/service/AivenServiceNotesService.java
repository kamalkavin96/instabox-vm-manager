package com.kamalkavin96.backend.aiven.service;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.dto.response.AivenServiceNotesResponse;
import com.kamalkavin96.backend.aiven.exception.AivenException;
import com.kamalkavin96.backend.aiven.repository.AivenServiceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AivenServiceNotesService {

    private final AivenServiceRepository serviceRepository;

    @Transactional
    public AivenServiceNotesResponse updateNotes(UUID id, String notes) {
        // PostgreSQL TEXT supports multiline notes but not NUL characters.
        if (id == null || notes == null || notes.indexOf(0) >= 0) {
            throw new AivenException(AivenErrorCode.INVALID_REQUEST);
        }

        // Empty or whitespace-only text clears the note; otherwise preserve it exactly.
        String value = notes.isBlank() ? "" : notes;
        if (serviceRepository.updateNotes(id, value) != 1) {
            throw new AivenException(AivenErrorCode.SERVICE_NOT_FOUND);
        }
        return new AivenServiceNotesResponse(id, value);
    }
}
