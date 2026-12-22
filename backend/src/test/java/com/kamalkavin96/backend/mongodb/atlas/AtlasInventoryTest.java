package com.kamalkavin96.backend.mongodb.atlas;

import com.kamalkavin96.backend.mongodb.atlas.client.AtlasApiClient;
import com.kamalkavin96.backend.mongodb.atlas.client.AtlasPaginationClient;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasDeploymentResponse;
import com.kamalkavin96.backend.mongodb.atlas.client.dto.AtlasPaginatedResponse;
import com.kamalkavin96.backend.mongodb.atlas.cluster.entity.AtlasClusterEntity;
import com.kamalkavin96.backend.mongodb.atlas.cluster.mapper.AtlasClusterMapper;
import com.kamalkavin96.backend.mongodb.atlas.cluster.repository.AtlasClusterRepository;
import com.kamalkavin96.backend.mongodb.atlas.cluster.service.AtlasClusterPersistenceService;
import com.kamalkavin96.backend.mongodb.atlas.config.AtlasProperties;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasApiException;
import com.kamalkavin96.backend.mongodb.atlas.exception.AtlasConflictException;
import com.kamalkavin96.backend.mongodb.atlas.project.entity.AtlasProjectEntity;
import com.kamalkavin96.backend.mongodb.atlas.project.repository.AtlasProjectRepository;
import org.junit.jupiter.api.Test;
import org.springframework.core.ParameterizedTypeReference;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AtlasInventoryTest {
    private final AtlasApiClient api = mock(AtlasApiClient.class);
    private final AtlasPaginationClient pages = new AtlasPaginationClient(api, new AtlasProperties());
    private final ParameterizedTypeReference<AtlasPaginatedResponse<String>> type = new ParameterizedTypeReference<>() {};
    private final AtlasPaginatedResponse<String> incomplete = new AtlasPaginatedResponse<>(List.of("a"), 2L, List.of());

    private List<String> fetch() {
        return pages.fetchAll(null, "/", Map.of(), Map.of(), "json", type, value -> value);
    }

    @Test
    void retriesFromScratch() {
        when(api.get(isNull(), eq("/"), anyMap(), anyMap(), eq("json"), eq(type)))
                .thenReturn(incomplete).thenReturn(new AtlasPaginatedResponse<>(List.of("b"), 1L, List.of()));
        assertEquals(List.of("b"), fetch());
    }

    @Test
    void rejectsPersistentlyIncompleteInventory() {
        when(api.get(isNull(), eq("/"), anyMap(), anyMap(), eq("json"), eq(type))).thenReturn(incomplete);
        assertThrows(AtlasApiException.class, this::fetch);
        verify(api, times(2)).get(isNull(), eq("/"), anyMap(), anyMap(), eq("json"), eq(type));
    }

    @Test
    void replacementCannotInheritLocalProfile() {
        var projects = mock(AtlasProjectRepository.class);
        var clusters = mock(AtlasClusterRepository.class);
        var mapper = mock(AtlasClusterMapper.class);
        var service = new AtlasClusterPersistenceService(clusters, projects, mapper);
        var project = new AtlasProjectEntity();
        project.setId(UUID.randomUUID());
        project.setProjectId("project");
        project.setAccountId(UUID.randomUUID());
        var cluster = new AtlasClusterEntity();
        cluster.setProjectId(project.getId());
        cluster.setAccountId(project.getAccountId());
        cluster.setClusterId("original");
        var deployment = mock(AtlasDeploymentResponse.class);
        when(deployment.groupId()).thenReturn("project");
        when(deployment.name()).thenReturn("production");
        when(deployment.id()).thenReturn("replacement");
        when(projects.findById(project.getId())).thenReturn(Optional.of(project));
        when(clusters.findByAccountIdAndProjectIdAndClusterName(project.getAccountId(), project.getId(), "production"))
                .thenReturn(Optional.of(cluster));
        assertThrows(AtlasConflictException.class, () -> service.upsert(project.getId(), deployment));
        verifyNoInteractions(mapper);
        verify(clusters, never()).saveAndFlush(any());
    }
}
