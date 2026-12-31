package com.kamalkavin96.backend.instabox.dto.response.machine;

import java.time.Instant;

public record InstaboxMachineNoteResponse(String machineId, String notes, Long revision, Instant updatedAt) {}
