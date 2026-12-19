package com.kamalkavin96.backend.instabox.terminal.library;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

class WorkspaceLibraryVersionTest {
    @Test
    void defaults() {
        assertEquals("1.0.0", WorkspaceLibraryService.nextVersion(null, null));
    }

    @Test
    void incrementsPatch() {
        assertEquals("1.2.4", WorkspaceLibraryService.nextVersion("1.2.3", "1.2.3"));
    }

    @Test
    void acceptsManualVersion() {
        assertEquals("2.0.0", WorkspaceLibraryService.nextVersion("1.2.3", "2.0.0"));
    }

    @Test
    void rejectsInvalidVersion() {
        assertThrows(ResponseStatusException.class, () -> WorkspaceLibraryService.nextVersion("1.2.3", "beta"));
    }
}
