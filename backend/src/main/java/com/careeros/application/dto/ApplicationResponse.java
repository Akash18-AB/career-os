package com.careeros.application.dto;

import com.careeros.application.ApplicationStatus;
import com.careeros.application.EmploymentType;
import com.careeros.application.VisaSponsorshipStatus;
import com.careeros.application.WorkArrangement;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record ApplicationResponse(
    UUID id,
    String companyName,
    String jobTitle,
    String jobDescription,
    String jobUrl,
    String location,
    EmploymentType employmentType,
    WorkArrangement workArrangement,
    LocalDate applicationDate,
    ApplicationStatus status,
    BigDecimal salaryMin,
    BigDecimal salaryMax,
    String salaryCurrency,
    LocalDate interviewDate,
    LocalDate followUpDate,
    VisaSponsorshipStatus visaSponsorshipStatus,
    String notes,
    Instant createdAt,
    Instant updatedAt
) {
}
