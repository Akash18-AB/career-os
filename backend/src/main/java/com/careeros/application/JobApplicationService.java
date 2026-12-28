package com.careeros.application;

import com.careeros.application.dto.ApplicationRequest;
import com.careeros.application.dto.ApplicationResponse;
import com.careeros.application.dto.DashboardResponse;
import com.careeros.application.dto.StatusEventResponse;
import com.careeros.auth.UserAccount;
import com.careeros.auth.UserRepository;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class JobApplicationService {

    private final JobApplicationRepository applicationRepository;
    private final ApplicationStatusEventRepository statusEventRepository;
    private final UserRepository userRepository;

    public JobApplicationService(
            JobApplicationRepository applicationRepository,
            ApplicationStatusEventRepository statusEventRepository,
            UserRepository userRepository) {
        this.applicationRepository = applicationRepository;
        this.statusEventRepository = statusEventRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<ApplicationResponse> list(
            String email,
            ApplicationStatus status,
            String company,
            String search,
            String sortOrder) {

        Sort sort = switch (sortOrder == null ? "newest" : sortOrder.toLowerCase()) {
            case "newest" -> Sort.by(Sort.Direction.DESC, "applicationDate")
                    .and(Sort.by(Sort.Direction.DESC, "createdAt"));
            case "oldest" -> Sort.by(Sort.Direction.ASC, "applicationDate")
                    .and(Sort.by(Sort.Direction.ASC, "createdAt"));
            default -> throw new IllegalArgumentException(
                    "Sort order must be 'newest' or 'oldest'.");
        };

        Specification<JobApplication> specification = ownedApplications(
                email,
                status,
                normalizedFilter(company),
                normalizedFilter(search));

        return applicationRepository.findAll(specification, sort)
                .stream()
                .map(JobApplicationService::toResponse)
                .toList();
    }

    @Transactional
    public ApplicationResponse create(String email, ApplicationRequest request) {
        validateSalaryRange(request);
        UserAccount owner = requireAccount(email);
        JobApplication application = new JobApplication(
                owner,
                request.companyName(),
                request.jobTitle(),
                request.jobDescription(),
                request.jobUrl(),
                request.location(),
                request.employmentType(),
                request.workArrangement(),
                request.applicationDate(),
                request.status(),
                request.salaryMin(),
                request.salaryMax(),
                request.salaryCurrency(),
                request.interviewDate(),
                request.followUpDate(),
                request.visaSponsorshipStatus(),
                request.notes());
        JobApplication saved = applicationRepository.save(application);
        statusEventRepository.save(new ApplicationStatusEvent(
                saved, owner, null, saved.getStatus()));
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public ApplicationResponse get(String email, UUID id) {
        return toResponse(requireOwnedApplication(email, id));
    }

    @Transactional
    public ApplicationResponse update(
            String email, UUID id, ApplicationRequest request) {
        validateSalaryRange(request);
        JobApplication application = requireOwnedApplication(email, id);
        ApplicationStatus previousStatus = application.getStatus();
        applyRequest(application, request);
        JobApplication saved = applicationRepository.save(application);
        recordStatusChange(saved, previousStatus, saved.getStatus());
        return toResponse(saved);
    }

    @Transactional
    public ApplicationResponse updateStatus(
            String email, UUID id, ApplicationStatus nextStatus) {
        JobApplication application = requireOwnedApplication(email, id);
        ApplicationStatus previousStatus = application.getStatus();
        if (previousStatus != nextStatus) {
            application.changeStatus(nextStatus);
            applicationRepository.save(application);
            recordStatusChange(application, previousStatus, nextStatus);
        }
        return toResponse(application);
    }

    @Transactional(readOnly = true)
    public List<StatusEventResponse> statusHistory(String email, UUID id) {
        requireOwnedApplication(email, id);
        return statusEventRepository
                .findByApplication_IdAndUser_EmailOrderByChangedAtAsc(id, email)
                .stream()
                .map(event -> new StatusEventResponse(
                        event.getId(),
                        event.getPreviousStatus(),
                        event.getNewStatus(),
                        event.getChangedAt()))
                .toList();
    }

    @Transactional
    public void delete(String email, UUID id) {
        applicationRepository.delete(requireOwnedApplication(email, id));
    }

    @Transactional(readOnly = true)
    public DashboardResponse dashboard(String email) {
        Map<ApplicationStatus, Long> counts =
                new EnumMap<>(ApplicationStatus.class);
        for (ApplicationStatus status : ApplicationStatus.values()) {
            counts.put(status, 0L);
        }
        applicationRepository.countStatusesByUserEmail(email)
                .forEach(row -> counts.put(row.getStatus(), row.getApplicationCount()));

        long total = counts.values().stream().mapToLong(Long::longValue).sum();
        long active = sum(counts, ApplicationStatus.APPLIED,
                ApplicationStatus.SCREENING,
                ApplicationStatus.INTERVIEW,
                ApplicationStatus.OFFER);
        long responses = sum(counts, ApplicationStatus.SCREENING,
                ApplicationStatus.INTERVIEW,
                ApplicationStatus.OFFER,
                ApplicationStatus.REJECTED);
        long responseDenominator = responses
                + counts.get(ApplicationStatus.APPLIED);
        double responseRate = responseDenominator == 0
                ? 0
                : Math.round(responses * 1000.0 / responseDenominator) / 10.0;

        YearMonth currentMonth = YearMonth.now(ZoneOffset.UTC);
        YearMonth firstMonth = currentMonth.minusMonths(5);
        Instant since = firstMonth.atDay(1)
                .atStartOfDay()
                .toInstant(ZoneOffset.UTC);
        Map<YearMonth, Long> activityByMonth = statusEventRepository
                .countActivityByMonth(email, since)
                .stream()
                .collect(Collectors.toMap(
                        row -> YearMonth.from(row.getMonthStart()),
                        MonthlyActivityProjection::getActivityCount));
        List<DashboardResponse.ActivityPoint> activity = new ArrayList<>();
        for (int offset = 0; offset < 6; offset++) {
            YearMonth month = firstMonth.plusMonths(offset);
            activity.add(new DashboardResponse.ActivityPoint(
                    month.toString(), activityByMonth.getOrDefault(month, 0L)));
        }

        List<DashboardResponse.StatusCount> breakdown = List.of(
                ApplicationStatus.values()).stream()
                .map(status -> new DashboardResponse.StatusCount(
                        status, counts.get(status)))
                .toList();

        return new DashboardResponse(
                total,
                active,
                counts.get(ApplicationStatus.INTERVIEW),
                counts.get(ApplicationStatus.OFFER),
                counts.get(ApplicationStatus.REJECTED),
                responseRate,
                breakdown,
                activity,
                applicationRepository
                        .findTop5ByUser_EmailOrderByCreatedAtDesc(email)
                        .stream()
                        .map(JobApplicationService::toResponse)
                        .toList(),
                applicationRepository
                        .findTop5ByUser_EmailAndStatusAndInterviewDateGreaterThanEqualOrderByInterviewDateAsc(
                                email, ApplicationStatus.INTERVIEW,
                                LocalDate.now(ZoneOffset.UTC))
                        .stream()
                        .map(JobApplicationService::toResponse)
                        .toList());
    }

    private UserAccount requireAccount(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Account no longer exists"));
    }

    private JobApplication requireOwnedApplication(String email, UUID id) {
        return applicationRepository.findOwnedById(id, email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Application not found"));
    }

    private void recordStatusChange(
            JobApplication application,
            ApplicationStatus previousStatus,
            ApplicationStatus nextStatus) {
        if (previousStatus != nextStatus) {
            statusEventRepository.save(new ApplicationStatusEvent(
                    application,
                    application.getUser(),
                    previousStatus,
                    nextStatus));
        }
    }

    private static void applyRequest(
            JobApplication application, ApplicationRequest request) {
        application.updateDetails(
                request.companyName(),
                request.jobTitle(),
                request.jobDescription(),
                request.jobUrl(),
                request.location(),
                request.employmentType(),
                request.workArrangement(),
                request.applicationDate(),
                request.status(),
                request.salaryMin(),
                request.salaryMax(),
                request.salaryCurrency(),
                request.interviewDate(),
                request.followUpDate(),
                request.visaSponsorshipStatus(),
                request.notes());
    }

    private static void validateSalaryRange(ApplicationRequest request) {
        BigDecimal minimum = request.salaryMin();
        BigDecimal maximum = request.salaryMax();
        if ((minimum == null) != (maximum == null)) {
            throw new IllegalArgumentException(
                    "Enter both minimum and maximum salary amounts.");
        }
        if (minimum != null && minimum.compareTo(maximum) > 0) {
            throw new IllegalArgumentException(
                    "Minimum salary cannot exceed maximum salary.");
        }
        if (request.salaryCurrency() != null && minimum == null) {
            throw new IllegalArgumentException(
                    "Salary currency requires a salary range.");
        }
    }

    private static String normalizedFilter(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private static Specification<JobApplication> ownedApplications(
            String email,
            ApplicationStatus status,
            String company,
            String search) {
        return (root, query, builder) -> {
            Join<JobApplication, UserAccount> owner = root.join("user");
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(builder.equal(owner.get("email"), email));

            if (status != null) {
                predicates.add(builder.equal(root.get("status"), status));
            }
            if (company != null) {
                predicates.add(containsIgnoreCase(
                        builder, root.get("companyName"), company));
            }
            if (search != null) {
                predicates.add(builder.or(
                        containsIgnoreCase(
                                builder, root.get("companyName"), search),
                        containsIgnoreCase(
                                builder, root.get("jobTitle"), search)));
            }
            return builder.and(predicates.toArray(Predicate[]::new));
        };
    }

    private static Predicate containsIgnoreCase(
            CriteriaBuilder builder,
            Expression<String> expression,
            String value) {
        String pattern = "%" + escapeLikePattern(value.toLowerCase(Locale.ROOT)) + "%";
        return builder.like(builder.lower(expression), pattern, '\\');
    }

    private static String escapeLikePattern(String value) {
        return value.replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }

    private static long sum(
            Map<ApplicationStatus, Long> counts,
            ApplicationStatus... statuses) {
        long sum = 0;
        for (ApplicationStatus status : statuses) {
            sum += counts.get(status);
        }
        return sum;
    }

    private static ApplicationResponse toResponse(JobApplication application) {
        return new ApplicationResponse(
                application.getId(),
                application.getCompanyName(),
                application.getJobTitle(),
                application.getJobDescription(),
                application.getJobUrl(),
                application.getLocation(),
                application.getEmploymentType(),
                application.getWorkArrangement(),
                application.getApplicationDate(),
                application.getStatus(),
                application.getSalaryMin(),
                application.getSalaryMax(),
                application.getSalaryCurrency(),
                application.getInterviewDate(),
                application.getFollowUpDate(),
                application.getVisaSponsorshipStatus(),
                application.getNotes(),
                application.getCreatedAt(),
                application.getUpdatedAt());
    }
}
