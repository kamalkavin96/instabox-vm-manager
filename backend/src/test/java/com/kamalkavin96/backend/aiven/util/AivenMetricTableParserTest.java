package com.kamalkavin96.backend.aiven.util;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;
import java.time.Instant;
import static org.junit.jupiter.api.Assertions.*;

class AivenMetricTableParserTest {
    private static final Instant NOW = Instant.parse("2026-12-29T13:31:00Z");
    private final JsonMapper mapper = JsonMapper.builder().build();

    @Test void googleCompatibleArrayRowsPreserveNodesAndMissingPoints() {
        var response = AivenMetricTableParser.parse("hour", mapper.readTree("""
                {"cpu_usage":{"data":{"cols":[{"label":"time","type":"date"},{"label":"node-1 (primary)","type":"number"},{"label":"node-2 (replica)","type":"number"}],
                "rows":[["2026-12-29T13:30:00Z",12,49],["2026-12-29T13:30:30Z",null,100]]}},
                "unknown_secret":{"data":{"password":"never-expose"}}}
                """), NOW);
        assertEquals(1, response.metrics().size());
        var series = response.metrics().getFirst().series();
        assertEquals(2, series.size());
        assertEquals("node-1 (primary)", series.getFirst().label());
        assertEquals(12.0, series.getFirst().points().getFirst().value());
        assertNull(series.getFirst().points().getLast().value());
        assertEquals(100.0, series.getLast().points().getLast().value());
        assertFalse(response.toString().contains("never-expose"));
    }

    @Test void googleDataTableCellsAndZeroAreSupported() {
        var response = AivenMetricTableParser.parse("hour", mapper.readTree("""
                {"disk_usage":{"cols":[{"label":"time","type":"datetime"},{"label":"node","type":"number"}],
                "rows":[{"c":[{"v":"Date(2026,11,29,13,30,0)"},{"v":0}]}]}}
                """), NOW);
        assertEquals(0.0, response.metrics().getFirst().series().getFirst().points().getFirst().value());
        assertEquals(Instant.parse("2026-12-29T13:30:00Z").toEpochMilli(),
                response.metrics().getFirst().series().getFirst().points().getFirst().timestamp());
    }

    @Test void invalidPercentAndUnknownFormatNeverBecomeZero() {
        var response = AivenMetricTableParser.parse("hour", mapper.readTree("""
                {"mem_usage":{"cols":[{"type":"date"},{"type":"number"}],"rows":[["2026-12-29T13:30:00Z",120]]},
                 "disk_usage":{"unrecognized":true},"net_send":{"cols":[{"type":"date"},{"type":"number"}],"rows":[]}}
                """), NOW);
        assertTrue(response.metrics().isEmpty());
        assertTrue(response.unreadableMetrics().containsAll(java.util.List.of("mem_usage", "disk_usage")));
    }
}
