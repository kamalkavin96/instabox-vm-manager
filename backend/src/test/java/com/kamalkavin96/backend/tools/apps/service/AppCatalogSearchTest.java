package com.kamalkavin96.backend.tools.apps.service;

import org.junit.jupiter.api.Test;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class AppCatalogSearchTest {
    private static AppCatalogSearch.Advanced settings(String field,String match){
        return new AppCatalogSearch.Advanced(field,match,null,null,null);
    }
    @Test void defaultsPreserveExistingSearchFields(){
        var term=AppCatalogSearch.term("  Git ",AppCatalogSearch.Advanced.defaults(),true);
        assertEquals("git",term.value());
        assertFalse(term.exact());
        assertTrue(term.properties().containsAll(List.of("name","url","tags","hostingAccount","region")));
        assertEquals("%git%",term.containsPattern());
        assertEquals(List.of("name","url","description","tags"),AppCatalogSearch.term("x",AppCatalogSearch.Advanced.defaults(),false).properties());
    }
    @Test void exactSearchScopesWholeTagsAndPreservesUrlCase(){
        var tag=AppCatalogSearch.term(" GiT ",settings("tag","exact"),false);
        assertTrue(tag.exact());
        assertEquals(List.of("tags"),tag.properties());
        assertEquals("%,git,%",tag.exactTagPattern().orElseThrow());
        assertTrue(AppCatalogSearch.term("git,github",settings("tag","exact"),false).exactTagPattern().isEmpty());
        assertTrue(AppCatalogSearch.term("x".repeat(49),settings("tag","exact"),false).exactTagPattern().isEmpty());
        assertEquals("https://example.com/CaseSensitive",AppCatalogSearch.term("https://example.com/CaseSensitive",settings("url","exact"),true).original());
        assertEquals(List.of("hostingAccount"),AppCatalogSearch.term("Account",settings("account","exact"),true).properties());
    }
    @Test void wildcardEscapingAndValidation(){
        var term=AppCatalogSearch.term("x_%\\y",settings("tag","contains"),true);
        assertEquals("%x\\_\\%\\\\y%",term.containsPattern());
        assertEquals("%,x\\_\\%\\\\y,%",term.exactTagPattern().orElseThrow());
        assertThrows(IllegalArgumentException.class,()->AppCatalogSearch.term("x",settings("account","exact"),false));
        assertThrows(IllegalArgumentException.class,()->AppCatalogSearch.term("x",settings("untrusted.property","exact"),true));
        assertThrows(IllegalArgumentException.class,()->AppCatalogSearch.term("x",settings("name","regex"),true));
        assertThrows(IllegalArgumentException.class,()->AppCatalogSearch.term("x".repeat(2049),settings("url","exact"),true));
    }
    @Test void legacyFavoriteAndExplicitNegativeFilter(){
        assertNull(AppCatalogSearch.favorite(false,null));
        assertEquals(Boolean.TRUE,AppCatalogSearch.favorite(true,null));
        assertEquals(Boolean.TRUE,AppCatalogSearch.favorite(false,"pinned"));
        assertEquals(Boolean.FALSE,AppCatalogSearch.favorite(false,"unpinned"));
        assertThrows(IllegalArgumentException.class,()->AppCatalogSearch.favorite(true,"unpinned"));
        assertThrows(IllegalArgumentException.class,()->AppCatalogSearch.favorite(false,"unknown"));
    }
}
