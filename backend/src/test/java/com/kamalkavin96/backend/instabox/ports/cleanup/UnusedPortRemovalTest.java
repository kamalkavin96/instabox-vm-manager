package com.kamalkavin96.backend.instabox.ports.cleanup;

import com.kamalkavin96.backend.instabox.client.InstaboxMachinesApiClient;
import com.kamalkavin96.backend.instabox.client.InstaboxPortsApiClient;
import com.kamalkavin96.backend.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto.Machine;
import com.kamalkavin96.backend.instabox.dto.client.response.ports.InstaboxPortListResponseDto;
import com.kamalkavin96.backend.instabox.dto.client.response.ports.InstaboxPortListResponseDto.Port;
import com.kamalkavin96.backend.instabox.entity.*;
import com.kamalkavin96.backend.instabox.repository.*;
import com.kamalkavin96.backend.instabox.services.InstaboxPortService;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class UnusedPortRemovalTest {
    private static class Fixture {
        InstaboxPortsRepository ports = mock(InstaboxPortsRepository.class);
        InstaboxMachineRepository machines = mock(InstaboxMachineRepository.class);
        InstaboxOrganizationRepository orgs = mock(InstaboxOrganizationRepository.class);
        InstaboxPortsApiClient api = mock(InstaboxPortsApiClient.class);
        InstaboxMachinesApiClient machineApi = mock(InstaboxMachinesApiClient.class);
        UnusedPortProbe probe = mock(UnusedPortProbe.class);
        PortCleanupReview review = new PortCleanupReview();
        InstaboxPortService service = new InstaboxPortService(ports, machines, orgs, api,
                mock(ObjectMapper.class), machineApi, probe, review);
        OffsetDateTime created = OffsetDateTime.parse("2026-01-01T00:00:00Z");
        Port target = new Port("port-a", "machine-a", 8090, "test", "http",
                "https://p1.instabox.tech/", created, "public", null);
        String token;
        Fixture() {
            var machine = new InstaboxMachineEntity(); machine.setMachineId("machine-a"); machine.setOrganizationId("org-a");
            var org = new InstaboxOrganizationEntity(); org.setApiKey("test-key");
            when(machines.findForPortUpdate("machine-a")).thenReturn(Optional.of(machine));
            when(orgs.findByOrganizationId("org-a")).thenReturn(Optional.of(org));
            var local = new InstaboxPortsEntity();
            local.setMachineId("machine-a"); local.setPortId(target.portId()); local.setPortName(target.portName());
            local.setPortNumber(target.portNumber()); local.setProtocol(target.protocol()); local.setUrl(target.url());
            local.setCreatedAt(created); local.setAccess(target.access());
            when(ports.findAllByMachineId("machine-a")).thenReturn(List.of(local));
            token = review.issue(PortCleanupIdentities.local(local));
            Machine live = mock(Machine.class);
            when(live.machineId()).thenReturn("machine-a"); when(live.orgId()).thenReturn("org-a");
            when(live.state()).thenReturn("running"); when(live.desiredState()).thenReturn("running");
            when(machineApi.getMachineDetails("machine-a", "test-key")).thenReturn(live);
            when(api.getSandboxPorts("machine-a", "test-key")).thenReturn(new InstaboxPortListResponseDto(true, List.of(target)));
        }
    }

    @Test void generic502IsRetained() {
        var f = new Fixture();
        when(f.probe.check(any())).thenReturn(new UnusedPortProbe.Result("KEEP", 502, "Other 502"));
        assertEquals("SKIPPED", f.service.deleteUnusedPort("machine-a", "port-a", f.token).outcome());
        verify(f.api, never()).removeMachinePort(anyString(), anyLong(), anyString());
    }

    @Test void replacementDuringProbeIsRetained() {
        var f = new Fixture();
        when(f.probe.check(any())).thenReturn(new UnusedPortProbe.Result("CANDIDATE", 502, "Empty"));
        var replacement = new Port("different-id","machine-a",8090,"test","http","https://p2.instabox.tech/",f.created,"public",null);
        when(f.api.getSandboxPorts("machine-a", "test-key")).thenReturn(new InstaboxPortListResponseDto(true, List.of(f.target)),
                new InstaboxPortListResponseDto(true, List.of(replacement)));
        assertEquals("SKIPPED", f.service.deleteUnusedPort("machine-a", "port-a", f.token).outcome());
        verify(f.api, never()).removeMachinePort(anyString(), anyLong(), anyString());
    }

    @Test void deletesOnlyAfterReceiptAndFreshRecheck() {
        var f = new Fixture();
        when(f.probe.check(any())).thenReturn(new UnusedPortProbe.Result("CANDIDATE", 502, "Empty"));
        assertEquals("DELETED", f.service.deleteUnusedPort("machine-a", "port-a", f.token).outcome());
        verify(f.api).removeMachinePort("machine-a", 8090L, "test-key");
        verify(f.api, times(2)).getSandboxPorts("machine-a", "test-key");
    }
}
