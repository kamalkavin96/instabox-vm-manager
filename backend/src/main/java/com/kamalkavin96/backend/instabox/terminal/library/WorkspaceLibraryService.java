package com.kamalkavin96.backend.instabox.terminal.library;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.time.Instant;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Service
public class WorkspaceLibraryService {
    private final WorkspaceItemRepository repository;

    public WorkspaceLibraryService(WorkspaceItemRepository repository) {
        this.repository = repository;
    }

    public record Step(String title, String script) {
    }

    public record Draft(String kind, String name, String category, String icon, String description,
            String version, String mode, String content, boolean pinned, List<Step> steps,
            Long revision) {
    }

    public record Item(String id, long revision, String kind, String name, String category, String icon,
            String description, String version, String mode, String content, boolean pinned,
            List<Step> steps, Instant createdAt, Instant updatedAt) {
    }

    private static ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private static String checked(String value, int max, boolean required) {
        String v = value == null ? "" : value;
        if (v.length() > max || (required && v.isBlank()) || v.indexOf(0) >= 0)
            throw bad("Invalid or oversized field");
        return v;
    }

    private static String label(String value, int max, boolean required) {
        String v = checked(value, max, required).trim();
        if (v.chars().anyMatch(Character::isISOControl))
            throw bad("Invalid label");
        return v;
    }

    private static String script(String value, int max, boolean required) {
        String v = checked(value, max, required);
        if (v.chars().anyMatch(c -> Character.isISOControl(c) && c != 9 && c != 10 && c != 13))
            throw bad("Scripts cannot contain terminal control characters");
        return v;
    }

    static String nextVersion(String previous, String requested) {
        if (requested != null && !requested.isBlank() && !requested.equals(previous)) {
            if (!requested.matches("[0-9]{1,7}\\.[0-9]{1,7}\\.[0-9]{1,7}"))
                throw bad("Version must be numeric major.minor.patch");
            return requested;
        }
        if (previous == null)
            return "1.0.0";
        String[] parts = previous.split("\\.");
        if (Integer.parseInt(parts[2]) >= 9_999_999)
            throw bad("Choose a new version manually");
        return parts[0] + "." + parts[1] + "." + (Integer.parseInt(parts[2]) + 1);
    }

    private void apply(WorkspaceItem e, Draft d, boolean create) {
        if (d == null || !Set.of("command", "shortcut", "software").contains(Objects.toString(d.kind(), "")))
            throw bad("Invalid library item kind");
        if (!create && !e.kind.equals(d.kind()))
            throw bad("Item kind cannot change");
        e.kind = d.kind();
        e.name = label(d.name(), 120, true);
        e.category = label(d.category(), 80, false);
        e.icon = label(d.icon(), 32, false);
        e.description = checked(d.description(), 1000, false);
        e.pinned = d.pinned();
        e.mode = e.kind.equals("software") ? Objects.toString(d.mode(), "plain") : "plain";
        if (!Set.of("plain", "steps").contains(e.mode))
            throw bad("Invalid script mode");
        e.steps.clear();
        if (e.mode.equals("steps")) {
            if (d.steps() == null || d.steps().isEmpty() || d.steps().size() > 30)
                throw bad("Provide 1 to 30 steps");
            int total = 0;
            for (Step step : d.steps()) {
                if (step == null)
                    throw bad("Invalid step");
                String body = script(step.script(), 24000, true);
                total += body.length();
                if (total > 24000)
                    throw bad("Combined steps exceed 24000 characters");
                e.steps.add(new ScriptStep(label(step.title(), 120, true), body));
            }
            e.content = "";
        } else {
            e.content = e.kind.equals("shortcut") ? label(d.content(), 80, true) : script(d.content(), 24000, true);
            if (e.kind.equals("shortcut")) {
                String key = e.content.toLowerCase(Locale.ROOT).replaceAll("\\s+", "");
                if (!key.matches(
                        "(enter|tab|esc|escape|backspace|space|up|down|left|right|home|end|insert|delete|pageup|pagedown|shift\\+tab|f([1-9]|1[0-2])|(ctrl|control)\\+[a-z]|alt\\+[a-z0-9]|(ctrl|control)\\+alt\\+[a-z]|(ctrl|alt|shift)\\+(up|down|left|right))"))
                    throw bad("Unsupported shortcut key combination");
            }
        }
        e.version = nextVersion(create ? null : e.version, d.version());
        e.updatedAt = Instant.now();
    }

    private Item view(WorkspaceItem e) {
        return new Item(e.id, e.revision, e.kind, e.name, e.category, e.icon, e.description, e.version, e.mode,
                e.content, e.pinned,
                e.steps.stream().map(s -> new Step(s.title, s.script)).toList(), e.createdAt, e.updatedAt);
    }

    @Transactional(readOnly = true)
    public List<Item> list(String owner) {
        return repository.findByOwnerAndKindNotOrderByPinnedDescNameAsc(owner, "init").stream().map(this::view)
                .toList();
    }

    @Transactional
    public Item create(String owner, Draft draft) {
        if (repository.countByOwnerAndKindNot(owner, "init") >= 500)
            throw bad("Library item limit reached");
        WorkspaceItem e = new WorkspaceItem();
        e.id = UUID.randomUUID().toString();
        e.owner = owner;
        e.createdAt = Instant.now();
        apply(e, draft, true);
        return view(repository.saveAndFlush(e));
    }

    private WorkspaceItem find(String owner, String id) {
        return repository.findByIdAndOwner(id, owner).filter(e -> !e.kind.equals("init"))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Item not found"));
    }

    private void checkRevision(WorkspaceItem e, Long revision) {
        if (revision == null || !Objects.equals(e.revision, revision))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Item changed; refresh and retry");
    }

    @Transactional
    public Item update(String owner, String id, Draft draft) {
        WorkspaceItem e = find(owner, id);
        if (draft == null)
            throw bad("Missing item");
        checkRevision(e, draft.revision());
        apply(e, draft, false);
        return view(repository.saveAndFlush(e));
    }

    @Transactional
    public void delete(String owner, String id, long revision) {
        WorkspaceItem e = find(owner, id);
        checkRevision(e, revision);
        repository.delete(e);
        repository.flush();
    }

    // One marker per owner prevents re-creating defaults after deliberate deletion.
    @Transactional
    public void initialize(String owner) {
        String id = UUID.nameUUIDFromBytes(("instabox-ssh-defaults-v2:" + owner).getBytes(StandardCharsets.UTF_8))
                .toString();
        if (repository.existsById(id))
            return;
        WorkspaceItem marker = new WorkspaceItem();
        marker.id = id;
        marker.owner = owner;
        marker.kind = "init";
        marker.name = "Defaults";
        marker.category = "";
        marker.icon = "";
        marker.description = "";
        marker.version = "1.0.0";
        marker.mode = "plain";
        marker.content = "";
        marker.createdAt = Instant.now();
        marker.updatedAt = marker.createdAt;
        // EntityManager persist is not required: a concurrent insert must be protected
        // by the primary key;
        // initialize endpoint returns conflict if another request wins (client
        // refreshes).
        repository.saveAndFlush(marker);
        String[][] commands = {
                { "htop", "htop", "Monitoring" }, { "btop", "btop", "Monitoring" }, { "mc", "mc", "Files" },
                { "top", "top", "Monitoring" }, { "Disk", "df -h", "System" }, { "Memory", "free -h", "System" },
                { "Uptime", "uptime", "System" }, { "Live logs", "journalctl -f", "Logs" },
                { "Docker", "docker ps -a", "Containers" }, { "Ports", "ss -tulnp", "Network" },
                { "Failed services", "systemctl --failed --no-pager", "System" }, { "Clear", "clear", "Shell" },
                { "Health snapshot", "hostname; uptime; free -h; df -h", "System" },
                { "Recent errors", "journalctl -p err -n 30 --no-pager", "Logs" },
                { "Listening sockets", "ss -lntup", "Network" }, { "Docker usage", "docker system df", "Containers" }
        };
        for (String[] c : commands)
            create(owner,
                    new Draft("command", c[0], c[2], "terminal", "", "1.0.0", "plain", c[1], true, List.of(), null));
        String[][] keys = { { "Interrupt", "Ctrl+C" }, { "End input", "Ctrl+D" }, { "Suspend", "Ctrl+Z" },
                { "Clear screen", "Ctrl+L" }, { "Search history", "Ctrl+R" }, { "Start of line", "Ctrl+A" },
                { "End of line", "Ctrl+E" }, { "Clear line", "Ctrl+U" }, { "Delete to end", "Ctrl+K" },
                { "Word erase", "Ctrl+W" }, { "Tab", "Tab" }, { "Escape", "Esc" }, { "Enter", "Enter" },
                { "Backspace", "Backspace" }, { "Up", "Up" }, { "Down", "Down" }, { "Left", "Left" },
                { "Right", "Right" },
                { "Page up", "PageUp" }, { "Page down", "PageDown" }, { "F1", "F1" }, { "F2", "F2" }, { "F5", "F5" },
                { "F10", "F10" } };
        for (String[] k : keys)
            create(owner, new Draft("shortcut", k[0], "Keyboard", "keyboard", "", "1.0.0", "plain", k[1], true,
                    List.of(), null));
    }
}
