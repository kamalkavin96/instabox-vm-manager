package com.kamalkavin96.backend.instabox.software;

import java.util.*;
import static com.kamalkavin96.backend.instabox.software.SoftwareInventoryResponse.Entry;

/** Parse machine-readable, locale-stable output. No shell execution here. */
public final class SoftwareInventoryParser {
    private SoftwareInventoryParser() {}

    private static List<String> completeLines(String output, boolean truncated) {
        if (output == null || output.isEmpty()) return List.of();
        String[] lines = output.split("\\r?\\n", -1);
        // Discard a possibly incomplete final record when the SSH limit is hit.
        int end = lines.length - (truncated ? 1 : 0);
        return Arrays.asList(lines).subList(0, Math.max(0, end));
    }

    public static List<Entry> installed(String output, boolean truncated) {
        Map<String, Entry> entries = new TreeMap<>();
        for (String line : completeLines(output, truncated)) {
            String[] fields = line.split("\\t", -1);
            // Status is "ii " for a normal installation, "hi " for a hold.
            // The second character is actual dpkg status, not requested action.
            if (fields.length != 5 || fields[0].length() < 2
                    || fields[0].charAt(1) != 'i' || fields[1].isBlank()) continue;
            entries.put(fields[1], Entry.pkg(fields[1],
                    fields[4].isBlank() ? "unknown" : fields[4], fields[2], fields[3]));
        }
        return List.copyOf(entries.values());
    }

    public static List<Entry> manual(String output, boolean truncated, List<Entry> installed) {
        Map<String, Entry> exact = new HashMap<>();
        Map<String, List<Entry>> byBase = new HashMap<>();
        for (Entry entry : installed) {
            exact.put(entry.name(), entry);
            String base = entry.name().split(":", 2)[0];
            byBase.computeIfAbsent(base, ignored -> new ArrayList<>()).add(entry);
        }
        Map<String, Entry> manual = new TreeMap<>();
        for (String line : completeLines(output, truncated)) {
            String name = line.trim();
            if (name.isEmpty()) continue;
            Entry entry = exact.get(name);
            if (entry == null && !name.contains(":")) {
                List<Entry> candidates = byBase.getOrDefault(name, List.of());
                if (candidates.size() == 1) entry = candidates.getFirst();
            }
            // apt-mark is authoritative even if package metadata is missing.
            manual.put(name, entry == null ? Entry.pkg(name, "unknown", null, null)
                    : Entry.pkg(name, entry.group(), entry.version(), entry.architecture()));
        }
        return List.copyOf(manual.values());
    }

    public static List<Entry> local(String output) {
        if (output == null || output.isEmpty()) return List.of();
        // GNU find emits six NUL-terminated fields. Spaces, tabs and even
        // newlines in filenames cannot shift field boundaries.
        String[] fields = output.split(String.valueOf((char) 0), -1);
        List<Entry> entries = new ArrayList<>();
        for (int i = 0; i + 6 < fields.length; i += 6) {
            String path = fields[i];
            String root = path.startsWith("/usr/local/bin/") ? "/usr/local/bin"
                    : path.startsWith("/opt/") ? "/opt" : null;
            if (root == null || path.length() <= root.length() + 1) continue;
            String name = path.substring(root.length() + 1);
            if (name.contains("/") || name.equals(".") || name.equals("..")) continue;
            String kind = switch (fields[i+1]) {
                case "d" -> "directory"; case "l" -> "symlink";
                case "f" -> "file"; default -> "other";
            };
            Long size = null;
            try { if ("file".equals(kind)) size = Long.valueOf(fields[i+5]); }
            catch (NumberFormatException ignored) { /* unknown size */ }
            entries.add(Entry.local(name, root, path, kind, fields[i+2],
                    fields[i+3] + ":" + fields[i+4], size));
        }
        entries.sort(Comparator.comparing(Entry::group).thenComparing(Entry::name));
        return List.copyOf(entries);
    }

    public static List<Entry> services(String output, boolean truncated) {
        Map<String, Entry> entries = new TreeMap<>();
        for (String line : completeLines(output, truncated)) {
            String[] fields = line.trim().split("\\s+");
            // Enabled is the unit-file state, not the current process state.
            if (fields.length < 2 || !fields[0].endsWith(".service")
                    ) continue;
            entries.put(fields[0], Entry.service(fields[0], fields[1],
                    fields.length >= 3 ? fields[2] : null));
        }
        return List.copyOf(entries.values());
    }

    public static List<Entry> withRuntimeStates(List<Entry> entries, String output, boolean truncated) {
        Map<String, String> states = new HashMap<>();
        for (String line : completeLines(output, truncated)) {
            String[] fields = line.trim().split("\\s+");
            if (fields.length >= 4 && fields[0].endsWith(".service"))
                states.put(fields[0], fields[2]);
        }
        // An absent unit is not assumed to be inactive; it may not be loaded.
        return entries.stream().map(entry -> entry.withActiveState(states.get(entry.name()))).toList();
    }
}
