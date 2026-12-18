package com.kamalkavin96.backend.aiven.dto.sync;

import com.kamalkavin96.backend.aiven.dto.client.response.AivenAccountDetailResponse.UserDetails;
import com.kamalkavin96.backend.aiven.dto.client.response.AivenOrganizationListResponse.OrganizationDetails;
import com.kamalkavin96.backend.aiven.dto.client.response.AivenProjectListResponse.ProjectDetails;
import com.kamalkavin96.backend.aiven.dto.client.response.AivenServiceListResponse.ServiceDetails;

import java.util.List;

public record AivenSyncSnapshot(

        UserDetails account,
        List<OrganizationSnapshot> organizations
    ) {
        public record OrganizationSnapshot(

                OrganizationDetails organization,
                List<ProjectSnapshot> projects
            ) {}

        public record ProjectSnapshot(

                ProjectDetails project,
                List<ServiceDetails> services
            ) {}
}
