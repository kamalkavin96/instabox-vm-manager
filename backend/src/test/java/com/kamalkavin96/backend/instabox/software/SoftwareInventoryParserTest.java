package com.kamalkavin96.backend.instabox.software;

import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class SoftwareInventoryParserTest {
    @Test void installedIncludesHeldAndRejectsRemovedPackages() {
        var rows = SoftwareInventoryParser.installed(
                "ii \tnginx\t1.2.3\tamd64\thttpd\nhi \tlibc6:amd64\t2.39\tamd64\tlibs\nrc \told\t1\tall\tmisc\n", false);
        assertEquals(2, rows.size());
        assertEquals("libc6:amd64", rows.getFirst().name());
        assertEquals("httpd", rows.getLast().group());
        assertEquals("1.2.3", rows.getLast().version());
    }

    @Test void manualEnrichesOnlyUnambiguousMetadataAndKeepsMissingNames() {
        var installed = SoftwareInventoryParser.installed(
                "ii \tlibc6:amd64\t2.39\tamd64\tlibs\nii \tlibc6:i386\t2.39\ti386\tlibs\nii \tnginx\t1\tamd64\thttpd\n", false);
        var rows = SoftwareInventoryParser.manual("libc6\nlibc6:i386\nnginx\ncustom\n", false, installed);
        assertEquals(4, rows.size());
        var custom = rows.stream().filter(item -> item.name().equals("custom")).findFirst().orElseThrow();
        assertNull(custom.version());
        var ambiguous = rows.stream().filter(item -> item.name().equals("libc6")).findFirst().orElseThrow();
        assertNull(ambiguous.architecture());
        var explicit = rows.stream().filter(item -> item.name().equals("libc6:i386")).findFirst().orElseThrow();
        assertEquals("i386", explicit.architecture());
        assertEquals("httpd", rows.getLast().group());
    }

    @Test void truncatedOutputDoesNotProducePartialRecords() {
        var packages = SoftwareInventoryParser.installed(
                "ii \tgood\t1\tall\tutils\nii \tpartial\t2\tall\tli", true);
        assertEquals(1, packages.size());
        assertEquals(List.of("good"), packages.stream().map(SoftwareInventoryResponse.Entry::name).toList());
        assertEquals(1, SoftwareInventoryParser.manual("known\npart", true, List.of()).size());
    }

    @Test void localPathsPreserveSpacesTabsAndNewlinesAndDoNotFollowSymlinks() {
        String nul = String.valueOf((char) 0);
        String entry = String.join(nul, "/opt/my tool\twith\nname", "d", "drwxr-xr-x", "root", "root", "4096") + nul;
        String link = String.join(nul, "/usr/local/bin/link", "l", "lrwxrwxrwx", "root", "root", "16") + nul;
        var rows = SoftwareInventoryParser.local(entry + link + "/opt/partial" + nul + "f");
        assertEquals(2, rows.size());
        assertEquals("my tool\twith\nname", rows.getFirst().name());
        assertEquals("directory", rows.getFirst().kind());
        assertNull(rows.getFirst().sizeBytes());
        assertEquals("symlink", rows.getLast().kind());
    }

    @Test void servicesKeepDisabledUnitsAndMergeRuntimeState() {
        var rows = SoftwareInventoryParser.services(
                "ssh.service enabled enabled\ncron.service enabled disabled\nfoo.service disabled enabled\nbar.timer enabled enabled\n", false);
        assertEquals(3, rows.size());
        assertEquals("cron.service", rows.getFirst().name());
        assertEquals("enabled", rows.getFirst().state());
        assertEquals("disabled", rows.getFirst().preset());
        var withRuntime = SoftwareInventoryParser.withRuntimeStates(rows,
                "cron.service loaded active running Cron\nfoo.service loaded failed failed Foo\n", false);
        assertEquals("active", withRuntime.getFirst().activeState());
        assertEquals("failed", withRuntime.get(1).activeState());
        assertNull(withRuntime.getLast().activeState());
    }
}
