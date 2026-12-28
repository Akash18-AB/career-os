package com.careeros.application.dto;

import com.careeros.application.ApplicationStatus;
import com.careeros.application.EmploymentType;
import com.careeros.application.VisaSponsorshipStatus;
import com.careeros.application.WorkArrangement;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record ApplicationRequest(
    @NotBlank @Size(max = 160) String companyName,
    @NotBlank @Size(max = 200) String jobTitle,
    @Size(max = 20000) String jobDescription,
    @Size(max = 2048)
    @Pattern(regexp = "(?i)^https?://\\S+$", message = "Job URL must be an HTTP or HTTPS URL")
    String jobUrl,
    @Size(max = 200) String location,
    EmploymentType employmentType,
    WorkArrangement workArrangement,
    @NotNull LocalDate applicationDate,
    @NotNull ApplicationStatus status,
    @DecimalMin("0.0") @Digits(integer = 10, fraction = 2) BigDecimal salaryMin,
    @DecimalMin("0.0") @Digits(integer = 10, fraction = 2) BigDecimal salaryMax,
    @Pattern(regexp = "[A-Z]{3}", message = "Salary currency must be a 3-letter uppercase code")
    String salaryCurrency,
    LocalDate interviewDate,
    LocalDate followUpDate,
    @NotNull VisaSponsorshipStatus visaSponsorshipStatus,
    @Size(max = 10000) String notes
) {
}
