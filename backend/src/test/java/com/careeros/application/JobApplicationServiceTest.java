package com.careeros.application;

import com.careeros.application.dto.ApplicationRequest;
import com.careeros.application.dto.ApplicationResponse;
import com.careeros.application.dto.DashboardResponse;
import com.careeros.auth.UserAccount;
import com.careeros.auth.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class JobApplicationServiceTest {

    private static final String EMAIL = "member@example.com";
    private final JobApplicationRepository applicationRepository =
            mock(JobApplicationRepository.class);
    private final ApplicationStatusEventRepository eventRepository =
            mock(ApplicationStatusEventRepository.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final UserAccount owner = new UserAccount(EMAIL, "encoded");
    private final JobApplicationService service = new JobApplicationService(
            applicationRepository, eventRepository, userRepository);

    @BeforeEach
    void setUp() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(owner));
        when(applicationRepository.save(any(JobApplication.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(eventRepository.save(any(ApplicationStatusEvent.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    void createsAndReadsAnOwnedApplicationAndRecordsItsInitialStatus() {
        ApplicationRequest request = request(ApplicationStatus.APPLIED, null, null);

        ApplicationResponse created = service.create(EMAIL, request);
        when(applicationRepository.findOwnedById(created.id(), EMAIL))
                .thenReturn(Optional.of(application(created.status())));

        assertEquals("Northstar", created.companyName());
        assertEquals(ApplicationStatus.APPLIED, created.status());
        assertEquals("Northstar", service.get(EMAIL, created.id()).companyName());
        verify(eventRepository).save(any(ApplicationStatusEvent.class));
    }

    @Test
    void updatesDetailsAndStatusAndDeletesTheOwnedApplication() {
        UUID id = UUID.randomUUID();
        JobApplication application = application(ApplicationStatus.APPLIED);
        when(applicationRepository.findOwnedById(id, EMAIL))
                .thenReturn(Optional.of(application));

        ApplicationResponse updated = service.update(
                EMAIL, id, request(ApplicationStatus.INTERVIEW, null, null));

        assertEquals(ApplicationStatus.INTERVIEW, updated.status());
        assertEquals("Northstar", updated.companyName());
        verify(eventRepository).save(any(ApplicationStatusEvent.class));

        service.delete(EMAIL, id);
        verify(applicationRepository).delete(application);
    }

    @Test
    void recordsOnlyRealStatusTransitions() {
        UUID id = UUID.randomUUID();
        JobApplication application = application(ApplicationStatus.INTERVIEW);
        when(applicationRepository.findOwnedById(id, EMAIL))
                .thenReturn(Optional.of(application));

        service.updateStatus(EMAIL, id, ApplicationStatus.INTERVIEW);
        verify(eventRepository, never()).save(any(ApplicationStatusEvent.class));

        ApplicationResponse changed =
                service.updateStatus(EMAIL, id, ApplicationStatus.OFFER);
        assertEquals(ApplicationStatus.OFFER, changed.status());
        verify(eventRepository).save(any(ApplicationStatusEvent.class));
    }

    @Test
    void hidesApplicationsOwnedByAnotherAccount() {
        UUID id = UUID.randomUUID();
        when(applicationRepository.findOwnedById(id, EMAIL))
                .thenReturn(Optional.empty());

        ResponseStatusException error = assertThrows(
                ResponseStatusException.class, () -> service.get(EMAIL, id));

        assertEquals(404, error.getStatusCode().value());
        verify(applicationRepository, never()).delete(any(JobApplication.class));
    }

    @Test
    void rejectsIncompleteOrReversedSalaryRanges() {
        ApplicationRequest incomplete =
                request(ApplicationStatus.APPLIED, new BigDecimal("90000"), null);
        ApplicationRequest reversed =
                request(ApplicationStatus.APPLIED,
                        new BigDecimal("120000"), new BigDecimal("90000"));

        assertThrows(IllegalArgumentException.class,
                () -> service.create(EMAIL, incomplete));
        assertThrows(IllegalArgumentException.class,
                () -> service.create(EMAIL, reversed));
        verify(applicationRepository, never()).save(any(JobApplication.class));
    }

    @Test
    void calculatesUserScopedStatisticsAndFillsEmptyActivityMonths() {
        List<ApplicationStatusCountProjection> statusCounts = List.of(
                statusCount(ApplicationStatus.APPLIED, 2),
                statusCount(ApplicationStatus.INTERVIEW, 1),
                statusCount(ApplicationStatus.OFFER, 1),
                statusCount(ApplicationStatus.REJECTED, 1),
                statusCount(ApplicationStatus.WISHLIST, 1));
        List<MonthlyActivityProjection> monthlyActivity = List.of(
                activityCount(YearMonth.now(ZoneOffset.UTC).atDay(1), 4));
        when(applicationRepository.countStatusesByUserEmail(EMAIL))
                .thenReturn(statusCounts);
        when(applicationRepository.findTop5ByUser_EmailOrderByCreatedAtDesc(EMAIL))
                .thenReturn(List.of());
        when(applicationRepository
                .findTop5ByUser_EmailAndStatusAndInterviewDateGreaterThanEqualOrderByInterviewDateAsc(
                        eq(EMAIL), eq(ApplicationStatus.INTERVIEW), any(LocalDate.class)))
                .thenReturn(List.of());
        when(eventRepository.countActivityByMonth(eq(EMAIL), any(Instant.class)))
                .thenReturn(monthlyActivity);

        DashboardResponse dashboard = service.dashboard(EMAIL);

        assertEquals(6, dashboard.totalApplications());
        assertEquals(4, dashboard.activeApplications());
        assertEquals(1, dashboard.interviews());
        assertEquals(1, dashboard.offers());
        assertEquals(1, dashboard.rejections());
        assertEquals(60.0, dashboard.responseRate());
        assertEquals(6, dashboard.applicationActivity().size());
        assertEquals(4, dashboard.applicationActivity().getLast().count());
        assertEquals(7, dashboard.statusBreakdown().size());
    }

    private static ApplicationRequest request(
            ApplicationStatus status, BigDecimal min, BigDecimal max) {
        return new ApplicationRequest(
                "Northstar",
                "Product Designer",
                "Design systems and product workflows",
                "https://jobs.example.com/role",
                "Remote",
                EmploymentType.FULL_TIME,
                WorkArrangement.REMOTE,
                LocalDate.of(2026, 12, 20),
                status,
                min,
                max,
                min == null ? null : "USD",
                null,
                null,
                VisaSponsorshipStatus.UNKNOWN,
                "Follow up next week");
    }

    private JobApplication application(ApplicationStatus status) {
        return new JobApplication(
                owner,
                "Northstar",
                "Product Designer",
                null,
                null,
                "Remote",
                EmploymentType.FULL_TIME,
                WorkArrangement.REMOTE,
                LocalDate.of(2026, 12, 20),
                status,
                null,
                null,
                null,
                null,
                null,
                VisaSponsorshipStatus.UNKNOWN,
                null);
    }

    private static ApplicationStatusCountProjection statusCount(
            ApplicationStatus status, long count) {
        ApplicationStatusCountProjection projection =
                mock(ApplicationStatusCountProjection.class);
        when(projection.getStatus()).thenReturn(status);
        when(projection.getApplicationCount()).thenReturn(count);
        return projection;
    }

    private static MonthlyActivityProjection activityCount(
            LocalDate month, long count) {
        MonthlyActivityProjection projection = mock(MonthlyActivityProjection.class);
        when(projection.getMonthStart()).thenReturn(month);
        when(projection.getActivityCount()).thenReturn(count);
        return projection;
    }
}
