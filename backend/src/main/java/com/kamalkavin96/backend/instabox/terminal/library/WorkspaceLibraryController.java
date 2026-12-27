package com.kamalkavin96.backend.instabox.terminal.library;

import java.security.Principal;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/instabox/ssh-library")
public class WorkspaceLibraryController {

    private static final String DEFAULT_OWNER = "cloud-manager";

    private final WorkspaceLibraryService service;

    private final boolean singleUserMode;

    public WorkspaceLibraryController(
            WorkspaceLibraryService service,
            @Value("${instabox.ssh-library.single-user-mode:false}") boolean singleUserMode) {

        this.service = service;
        this.singleUserMode = singleUserMode;
    }

    // ============================================================
    // OWNER RESOLUTION
    // ============================================================

    private String owner(Principal principal) {

        if (principal != null) {
            // Keep existing single-owner data visible after authentication is added.
            if (singleUserMode) return DEFAULT_OWNER;

            String username = principal.getName();

            if (username != null
                    && !username.isBlank()
                    && username.length() <= 255) {

                return username;
            }
        }

        throw new ResponseStatusException(
                HttpStatus.UNAUTHORIZED,
                "Authenticated user required");
    }

    // ============================================================
    // GET ALL LIBRARY ITEMS
    // ============================================================

    @GetMapping
    public List<WorkspaceLibraryService.Item> list(
            Principal principal) {

        return service.list(owner(principal));
    }

    // ============================================================
    // INITIALIZE DEFAULT COMMANDS AND SHORTCUTS
    // ============================================================

    @PostMapping("/initialize")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void initialize(Principal principal) {

        service.initialize(owner(principal));
    }

    // ============================================================
    // CREATE LIBRARY ITEM
    // ============================================================

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public WorkspaceLibraryService.Item create(
            Principal principal,
            @RequestBody WorkspaceLibraryService.Draft draft) {

        return service.create(
                owner(principal),
                draft);
    }

    // ============================================================
    // UPDATE LIBRARY ITEM
    // ============================================================

    @PutMapping("/{id}")
    public WorkspaceLibraryService.Item update(
            Principal principal,
            @PathVariable("id") String id,
            @RequestBody WorkspaceLibraryService.Draft draft) {

        return service.update(
                owner(principal),
                id,
                draft);
    }

    // ============================================================
    // DELETE LIBRARY ITEM
    // ============================================================

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            Principal principal,
            @PathVariable("id") String id,
            @RequestParam("revision") long revision) {

        service.delete(
                owner(principal),
                id,
                revision);
    }

    // ============================================================
    // HANDLE CONCURRENT UPDATE CONFLICTS
    // ============================================================

    @ExceptionHandler({
            OptimisticLockingFailureException.class,
            DataIntegrityViolationException.class
    })
    @ResponseStatus(HttpStatus.CONFLICT)
    public void conflict() {
        // The client must refresh the item before retrying.
    }
}