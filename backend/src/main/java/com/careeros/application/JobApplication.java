package com.careeros.application;

import com.careeros.auth.UserAccount;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(
    name = "job_applications",
    indexes = {
        @Index(name = "idx_job_applications_user_status", columnList = "user_id,status"),
        @Index(name = "idx_job_applications_user_created", columnList = "user_id,created_at")
    },
    uniqueConstraints = @UniqueConstraint(
        name = "uq_job_applications_id_user",
        columnNames = {"id", "user_id"}
    )
)
public class JobApplication {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private UserAccount user;

    @Column(name = "company_name", nullable = false, length = 160)
    private String companyName;

    @Column(name = "job_title", nullable = false, length = 200)
    private String jobTitle;

    @Column(name = "job_description", columnDefinition = "TEXT")
    private String jobDescription;

    @Column(name = "job_url", length = 2048)
    private String jobUrl;

    @Column(length = 200)
    private String location;

    @Enumerated(EnumType.STRING)
    @Column(name = "employment_type", length = 32)
    private EmploymentType employmentType;

    @Enumerated(EnumType.STRING)
    @Column(name = "work_arrangement", length = 32)
    private WorkArrangement workArrangement;

    @Column(name = "application_date", nullable = false)
    private LocalDate applicationDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ApplicationStatus status;

    @Column(name = "salary_min", precision = 12, scale = 2)
    private BigDecimal salaryMin;

    @Column(name = "salary_max", precision = 12, scale = 2)
    private BigDecimal salaryMax;

    @Column(name = "salary_currency", length = 3)
    private String salaryCurrency;

    @Column(name = "interview_date")
    private LocalDate interviewDate;

    @Column(name = "follow_up_date")
    private LocalDate followUpDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "visa_sponsorship_status", nullable = false, length = 32)
    private VisaSponsorshipStatus visaSponsorshipStatus;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected JobApplication() {
    }

    public JobApplication(
            UserAccount user,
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
            String notes) {

        this.user = user;
        updateDetails(
            companyName,
            jobTitle,
            jobDescription,
            jobUrl,
            location,
            employmentType,
            workArrangement,
            applicationDate,
            status,
            salaryMin,
            salaryMax,
            salaryCurrency,
            interviewDate,
            followUpDate,
            visaSponsorshipStatus,
            notes
        );
    }

    public void updateDetails(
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
            String notes) {

        this.companyName = companyName.trim();
        this.jobTitle = jobTitle.trim();
        this.jobDescription = jobDescription;
        this.jobUrl = jobUrl;
        this.location = location;
        this.employmentType = employmentType;
        this.workArrangement = workArrangement;
        this.applicationDate = applicationDate;
        this.status = status;
        this.salaryMin = salaryMin;
        this.salaryMax = salaryMax;
        this.salaryCurrency = salaryCurrency;
        this.interviewDate = interviewDate;
        this.followUpDate = followUpDate;
        this.visaSponsorshipStatus = visaSponsorshipStatus;
        this.notes = notes;
        this.updatedAt = Instant.now();
    }

    void changeStatus(ApplicationStatus status) {
        this.status = status;
        this.updatedAt = Instant.now();
    }

    @jakarta.persistence.PrePersist
    void setCreationTimestamps() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UserAccount getUser() { return user; }
    public String getCompanyName() { return companyName; }
    public String getJobTitle() { return jobTitle; }
    public String getJobDescription() { return jobDescription; }
    public String getJobUrl() { return jobUrl; }
    public String getLocation() { return location; }
    public EmploymentType getEmploymentType() { return employmentType; }
    public WorkArrangement getWorkArrangement() { return workArrangement; }
    public LocalDate getApplicationDate() { return applicationDate; }
    public ApplicationStatus getStatus() { return status; }
    public BigDecimal getSalaryMin() { return salaryMin; }
    public BigDecimal getSalaryMax() { return salaryMax; }
    public String getSalaryCurrency() { return salaryCurrency; }
    public LocalDate getInterviewDate() { return interviewDate; }
    public LocalDate getFollowUpDate() { return followUpDate; }
    public VisaSponsorshipStatus getVisaSponsorshipStatus() { return visaSponsorshipStatus; }
    public String getNotes() { return notes; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
