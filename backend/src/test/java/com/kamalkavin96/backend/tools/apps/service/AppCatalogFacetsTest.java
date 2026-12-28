package com.kamalkavin96.backend.tools.apps.service;

import com.kamalkavin96.backend.tools.apps.dto.AppFilterOption;
import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class AppCatalogFacetsTest {
    @Test
    void countsAllGroupedAppsOncePerTagAndIgnoresCase() {
        var result=AppCatalogFacets.tags(List.of(
            new Object[]{"Git,git,AI", 3L},
            new Object[]{"git,Database", 2L},
            new Object[]{"AI,GitHub", 4L},
            new Object[]{"", 10L}));
        assertEquals(List.of(
            new AppFilterOption("ai","AI",7),
            new AppFilterOption("database","Database",2),
            new AppFilterOption("git","Git",5),
            new AppFilterOption("github","GitHub",4)),result);
    }

    @Test
    void mergesCategoryAndEnvironmentCaseVariantsButExcludesBlankValues() {
        assertEquals(List.of(new AppFilterOption("production","Production",7),
                new AppFilterOption("staging","Staging",2)),
            AppCatalogFacets.values(List.of(new Object[]{"Production",5L},
                new Object[]{"production",2L},new Object[]{"Staging",2L},new Object[]{"",9L})));
        assertTrue(AppCatalogFacets.values(List.of()).isEmpty());
        assertTrue(AppCatalogFacets.tags(List.of()).isEmpty());
    }

    @Test
    void matchesWholeTagsAndEscapesSqlWildcards() {
        assertEquals("%,git,%",AppCatalogFacets.tagPattern(" Git "));
        assertEquals("%,a\\_b\\%c\\\\d,%",AppCatalogFacets.tagPattern("a_b%c\\d"));
        assertEquals("",AppCatalogFacets.tagPattern(null));
        assertThrows(IllegalArgumentException.class,()->AppCatalogFacets.tagPattern("a,b"));
        assertThrows(IllegalArgumentException.class,()->AppCatalogFacets.tagPattern("a\nb"));
        assertThrows(IllegalArgumentException.class,()->AppCatalogFacets.tagPattern("a".repeat(49)));
        assertEquals("production",AppCatalogFacets.exactValue(" Production ",100,"Environment"));
    }
}
