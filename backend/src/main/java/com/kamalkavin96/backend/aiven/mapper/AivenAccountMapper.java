package com.kamalkavin96.backend.aiven.mapper;

import java.time.Instant;

import org.springframework.stereotype.Component;

import com.kamalkavin96.backend.aiven.entity.AivenAccountEntity;
import com.kamalkavin96.backend.aiven.dto.client.response.AivenAccountDetailResponse.UserDetails;

@Component
public class AivenAccountMapper {

    public void update(
            AivenAccountEntity entity,
            UserDetails dto) {

        entity.setUserId(dto.getUserId());
        entity.setRealName(dto.getRealName());
        entity.setUser(dto.getEmail());
        entity.setState(dto.getState());
        entity.setTenant(dto.getTenant());
        entity.setCreateTime(dto.getCreateTime());
        entity.setCountry(dto.getCountry());
        entity.setDepartment(dto.getDepartment());
        entity.setJobTitle(dto.getJobTitle());

        entity.setSyncedAt(Instant.now());
    }
}