package com.kamalkavin96.backend.aiven.service;

import com.kamalkavin96.backend.aiven.constant.AivenErrorCode;
import com.kamalkavin96.backend.aiven.entity.AivenServiceEntity;
import com.kamalkavin96.backend.aiven.exception.AivenException;
import com.kamalkavin96.backend.aiven.repository.AivenServiceRepository;
import jakarta.persistence.Column;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AivenServiceNotesServiceTest {
    private final AivenServiceRepository repository = mock(AivenServiceRepository.class);
    private final AivenServiceNotesService service = new AivenServiceNotesService(repository);
    private final UUID id = UUID.randomUUID();

    @Test
    void preservesLongMultilineNotesExactly() {
        String text = "pg-main → Infrastructure Manager\nDatabase: infra_db\n" + "usage details ".repeat(10_000);
        when(repository.updateNotes(id, text)).thenReturn(1);

        var response = service.updateNotes(id, text);

        assertEquals(id, response.id());
        assertEquals(text, response.notes());
        verify(repository).updateNotes(id, text);
        verifyNoMoreInteractions(repository);
    }

    @Test
    void emptyOrWhitespaceClearsNotes() {
        when(repository.updateNotes(id, "")).thenReturn(1);
        assertEquals("", service.updateNotes(id, " \n\t").notes());
        verify(repository).updateNotes(id, "");
    }

    @Test
    void nonexistentServiceDoesNotCreateNewService() {
        when(repository.updateNotes(id, "notes")).thenReturn(0);
        var error = assertThrows(AivenException.class, () -> service.updateNotes(id, "notes"));
        assertEquals(AivenErrorCode.SERVICE_NOT_FOUND, error.getErrorCode());
    }

    @Test
    void invalidTextIsRejectedWithoutDatabaseWrite() {
        assertEquals(AivenErrorCode.INVALID_REQUEST,
                assertThrows(AivenException.class, () -> service.updateNotes(id, null)).getErrorCode());
        assertEquals(AivenErrorCode.INVALID_REQUEST,
                assertThrows(AivenException.class, () -> service.updateNotes(id, "a" + (char) 0)).getErrorCode());
        verifyNoInteractions(repository);
    }

    @Test
    void providerSynchronizationCannotWriteNotesThroughEntityUpdates() throws Exception {
        Column column = AivenServiceEntity.class.getDeclaredField("notes").getAnnotation(Column.class);
        assertNotNull(column);
        assertEquals("TEXT", column.columnDefinition());
        assertFalse(column.updatable());
        assertFalse(column.insertable());
    }
}
