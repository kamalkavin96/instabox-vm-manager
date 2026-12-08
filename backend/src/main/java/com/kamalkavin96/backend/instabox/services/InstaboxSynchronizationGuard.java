package com.kamalkavin96.backend.instabox.services;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.kamalkavin96.backend.instabox.entity.InstaboxMachineEntity;
import com.kamalkavin96.backend.instabox.entity.InstaboxOrganizationEntity;
import com.kamalkavin96.backend.instabox.repository.InstaboxMachineRepository;
import com.kamalkavin96.backend.instabox.repository.InstaboxOrganizationRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class InstaboxSynchronizationGuard {

    private final InstaboxOrganizationRepository organizationRepository;

    private final InstaboxMachineRepository machineRepository;

    // =====================================================
    // LOCK ORGANIZATION
    // =====================================================

    @Transactional(propagation = Propagation.MANDATORY)
    public InstaboxOrganizationEntity lockOrganization(
            String organizationId) {

        return organizationRepository

                .findByOrganizationIdForUpdate(
                        organizationId)

                .orElseThrow(() ->
                        new ResponseStatusException(

                                HttpStatus.NOT_FOUND,

                                "Organization not found"));
    }

    // =====================================================
    // CHECK ACTIVE RECREATION
    // =====================================================

    @Transactional(propagation = Propagation.MANDATORY)
    public boolean hasActiveRecreation(
            String organizationId) {

        lockOrganization(organizationId);

        return machineRepository
                .existsByOrganizationIdAndActiveJobIdIsNotNull(
                        organizationId);
    }

    // =====================================================
    // ASSERT ORGANIZATION IS MUTABLE
    // =====================================================

    @Transactional(propagation = Propagation.MANDATORY)
    public void assertOrganizationMutable(
            String organizationId) {

        if (hasActiveRecreation(organizationId)) {

            throw new ResponseStatusException(

                    HttpStatus.CONFLICT,

                    "Organization has an active machine recreation");
        }
    }

    // =====================================================
    // ASSERT MACHINE IS MUTABLE
    // =====================================================

    @Transactional(propagation = Propagation.MANDATORY)
    public InstaboxMachineEntity lockMutableMachine(
            String organizationId,
            String machineId) {

        assertOrganizationMutable(
                organizationId);

        InstaboxMachineEntity machine =
                machineRepository

                        .findByMachineIdForUpdate(machineId)

                        .orElseThrow(() ->
                                new ResponseStatusException(

                                        HttpStatus.NOT_FOUND,

                                        "Machine not found"));

        if (!organizationId.equals(
                machine.getOrganizationId())) {

            throw new ResponseStatusException(

                    HttpStatus.CONFLICT,

                    "Machine organization mismatch");
        }

        if (machine.getActiveJobId() != null) {

            throw new ResponseStatusException(

                    HttpStatus.CONFLICT,

                    "Machine recreation is active");
        }

        return machine;
    }

    // =====================================================
    // CHECK RETIRED MACHINE ID
    // =====================================================

    @Transactional(propagation = Propagation.MANDATORY)
    public boolean isRetiredMachine(
            String organizationId,
            String machineId) {

        return machineRepository
                .existsByOrganizationIdAndPreviousMachineId(

                        organizationId,

                        machineId);
    }
}