package com.careeros.application;

import com.careeros.application.dto.ApplicationResponse;
import com.careeros.auth.UserAccount;
import com.careeros.auth.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.datasource.url=${CAREEROS_TEST_DATABASE_URL}",
        "spring.datasource.username=${CAREEROS_TEST_DATABASE_USER}",
        "spring.datasource.password=${CAREEROS_TEST_DATABASE_PASSWORD}"
})
@AutoConfigureMockMvc
@EnabledIfEnvironmentVariable(
        named = "CAREEROS_TEST_DATABASE_URL",
        matches = "jdbc:postgresql:.+")
@Transactional
class JobApplicationListingPostgresTest {

    @Autowired
    private JobApplicationService service;

    @Autowired
    private JobApplicationRepository applicationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private MockMvc mockMvc;

    private String ownerEmail;

    @BeforeEach
    void setUp() {
        ownerEmail = "listing-" + UUID.randomUUID() + "@example.test";
        UserAccount owner = userRepository.save(
                new UserAccount(ownerEmail,
                        passwordEncoder.encode("postgres test password")));
        UserAccount otherOwner = userRepository.save(
                new UserAccount("other-" + UUID.randomUUID() + "@example.test", "encoded"));

        applicationRepository.saveAll(List.of(
                application(owner, "Northstar Analytics", "Senior Product Designer",
                        ApplicationStatus.APPLIED, LocalDate.of(2026, 12, 10)),
                application(owner, "Northstar Labs", "Data Engineer",
                        ApplicationStatus.INTERVIEW, LocalDate.of(2026, 12, 9)),
                application(owner, "Acme Design", "Product Designer",
                        ApplicationStatus.APPLIED, LocalDate.of(2026, 12, 8)),
                application(otherOwner, "Northstar Hidden", "Product Designer",
                        ApplicationStatus.APPLIED, LocalDate.of(2026, 12, 11))));
    }

    @Test
    void listsOwnedApplicationsWithNoFiltersAndKeepsSortOrder() {
        List<ApplicationResponse> applications =
                service.list(ownerEmail, null, null, null, "newest");

        assertEquals(3, applications.size());
        assertEquals(
                List.of("Senior Product Designer", "Data Engineer", "Product Designer"),
                applications.stream().map(ApplicationResponse::jobTitle).toList());
    }

    @Test
    void treatsEmptySearchAsNoSearchFilter() {
        assertEquals(3, service.list(
                ownerEmail, null, "", "", "newest").size());
    }

    @Test
    void authenticatedHttpListingReturnsResultsWithEmptySearch() throws Exception {
        MvcResult csrfResult = mockMvc.perform(get("/api/v1/auth/csrf"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode csrf = objectMapper.readTree(
                csrfResult.getResponse().getContentAsString());
        MockHttpSession csrfSession =
                (MockHttpSession) csrfResult.getRequest().getSession(false);
        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .session(csrfSession)
                        .header(csrf.get("headerName").asText(),
                                csrf.get("token").asText())
                        .param("email", ownerEmail)
                        .param("password", "postgres test password"))
                .andExpect(status().isNoContent())
                .andReturn();
        MockHttpSession session =
                (MockHttpSession) loginResult.getRequest().getSession(false);

        MvcResult listResult = mockMvc.perform(
                        get("/api/v1/applications")
                                .session(session)
                                .param("search", ""))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode applications = objectMapper.readTree(
                listResult.getResponse().getContentAsString());

        assertEquals(3, applications.size());
    }

    @Test
    void returnsNoApplicationsForNonMatchingSearch() {
        assertEquals(0, service.list(
                ownerEmail, null, null, "does-not-exist", "newest").size());
    }

    @Test
    void searchesCompanyAndTitleCaseInsensitively() {
        List<ApplicationResponse> applications = service.list(
                ownerEmail, null, null, "pRoDuCt", "newest");

        assertEquals(2, applications.size());
    }

    @Test
    void filtersCompanyCaseInsensitively() {
        List<ApplicationResponse> applications = service.list(
                ownerEmail, null, "NORTHSTAR", null, "newest");

        assertEquals(2, applications.size());
        assertEquals(
                List.of("Northstar Analytics", "Northstar Labs"),
                applications.stream().map(ApplicationResponse::companyName).toList());
    }

    @Test
    void filtersByStatus() {
        List<ApplicationResponse> applications = service.list(
                ownerEmail, ApplicationStatus.APPLIED, null, null, "newest");

        assertEquals(2, applications.size());
        assertEquals(
                List.of(ApplicationStatus.APPLIED, ApplicationStatus.APPLIED),
                applications.stream().map(ApplicationResponse::status).toList());
    }

    @Test
    void combinesCompanyStatusAndSearchFiltersWithoutLeakingOtherOwners() {
        List<ApplicationResponse> applications = service.list(
                ownerEmail,
                ApplicationStatus.INTERVIEW,
                "northstar",
                "ENGINEER",
                "newest");

        assertEquals(1, applications.size());
        assertEquals("Northstar Labs", applications.getFirst().companyName());
        assertEquals("Data Engineer", applications.getFirst().jobTitle());
    }

    private static JobApplication application(
            UserAccount owner,
            String company,
            String title,
            ApplicationStatus status,
            LocalDate applicationDate) {
        return new JobApplication(
                owner,
                company,
                title,
                null,
                null,
                null,
                null,
                null,
                applicationDate,
                status,
                null,
                null,
                null,
                null,
                null,
                VisaSponsorshipStatus.UNKNOWN,
                null);
    }
}
