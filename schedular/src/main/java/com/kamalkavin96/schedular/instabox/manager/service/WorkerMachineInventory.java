package com.kamalkavin96.schedular.instabox.manager.service;

import com.kamalkavin96.schedular.instabox.client.InstaboxMachinesApiClient;
import com.kamalkavin96.schedular.instabox.dto.client.response.machines.InstaboxMachinesListResponseDto.Machine;
import com.kamalkavin96.schedular.instabox.entity.InstaboxOrganizationEntity;
import com.kamalkavin96.schedular.instabox.mapper.InstaboxMachineMapper;
import com.kamalkavin96.schedular.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.schedular.instabox.repository.InstaboxOrganizationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;
import java.time.OffsetDateTime;

/** Minimal provider inventory adapter: no SSH, ports, provisioning, UI or other service dependencies. */
@Service @RequiredArgsConstructor
public class WorkerMachineInventory {
    private final InstaboxMachineRepository machines;
    private final InstaboxOrganizationRepository organizations;
    private final InstaboxMachinesApiClient client;
    public record LiveMachine(String organizationId, Machine remote) {}

    @Transactional
    public LiveMachine refreshMachineDetails(String machineId) {
        var existing=machines.findForPortUpdate(machineId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,"Machine not found"));
        var organization=findOrginizationById(existing.getOrganizationId());
        if (!StringUtils.hasText(organization.getApiKey()))
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Organization API key unavailable");
        Machine remote=client.getMachineDetails(machineId,organization.getApiKey());
        if (remote==null || !machineId.equals(remote.machineId()) || !StringUtils.hasText(remote.state())
                || (remote.orgId()!=null && !existing.getOrganizationId().equals(remote.orgId())))
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Invalid provider machine identity");
        if (remote.revision()!=null && existing.getRevision()!=null && remote.revision()<existing.getRevision())
            throw new ResponseStatusException(HttpStatus.CONFLICT,"Older provider machine revision");
        InstaboxMachineMapper.mergeRemote(existing,remote);
        existing.setSyncedAt(OffsetDateTime.now());
        machines.save(existing);
        return new LiveMachine(existing.getOrganizationId(),remote);
    }

    @Transactional(readOnly=true)
    public InstaboxOrganizationEntity findOrginizationById(String id) {
        return organizations.findByOrganizationId(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,"Organization not found"));
    }
}
