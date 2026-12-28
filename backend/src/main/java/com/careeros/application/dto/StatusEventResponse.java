package com.careeros.application.dto;

import com.careeros.application.ApplicationStatus;

import java.time.Instant;
import java.util.UUID;

public record StatusEventResponse(
    UUID id,
    ApplicationStatus previousStatus,
    ApplicationStatus newStatus,
    Instant changedAt
) {
}
