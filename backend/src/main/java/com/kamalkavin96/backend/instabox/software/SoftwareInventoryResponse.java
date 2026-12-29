package com.kamalkavin96.backend.instabox.software;

import java.time.Instant;
import java.util.List;

public record SoftwareInventoryResponse(
        String category, Instant collectedAt, List<Entry> items,
        boolean truncated, List<String> warnings) {

    // A common row shape for the four inventory views. Inapplicable fields are null.
    public record Entry(String name, String group, String version, String architecture,
                        String path, String kind, String permissions, String owner,
                        Long sizeBytes, String state, String preset, String activeState) {
        static Entry pkg(String name, String section, String version, String architecture) {
            return new Entry(name, section, version, architecture, null, "package",
                    null, null, null, null, null, null);
        }
        static Entry local(String name, String root, String path, String type,
                           String permissions, String owner, Long sizeBytes) {
            return new Entry(name, root, null, null, path, type, permissions, owner,
                    sizeBytes, null, null, null);
        }
        static Entry service(String name, String state, String preset) {
            return new Entry(name, "systemd", null, null, null, "service",
                    null, null, null, state, preset, null);
        }
        Entry withActiveState(String status) {
            return new Entry(name, group, version, architecture, path, kind, permissions, owner, sizeBytes, state, preset, status);
        }
    }
}
