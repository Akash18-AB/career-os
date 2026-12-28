package com.careeros.application;

import com.careeros.application.dto.ApplicationResponse;
import com.careeros.application.dto.DashboardResponse;
import com.careeros.auth.AuthController;
import com.careeros.auth.RegistrationService;
import com.careeros.auth.SecurityConfig;
import com.careeros.auth.UserAccount;
import com.careeros.auth.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {
        AuthController.class,
        JobApplicationController.class,
        DashboardController.class
})
@Import(SecurityConfig.class)
class JobApplicationControllerTest {

    private static final String EMAIL = "member@example.com";
    private static final String PASSWORD = "a secure test password";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private JobApplicationService service;

    @MockitoBean
    private RegistrationService registrationService;

    @MockitoBean
    private UserRepository userRepository;

    @Test
    void requiresAuthenticationForApplicationsAndDashboard() throws Exception {
        mockMvc.perform(get("/api/v1/applications"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/dashboard"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void listsOnlyForTheAuthenticatedUserAndPassesFilters() throws Exception {
        MockHttpSession session = authenticatedSession();
        when(service.list(
                EMAIL, ApplicationStatus.APPLIED, "north", "designer", "oldest"))
                .thenReturn(List.of());

        mockMvc.perform(get("/api/v1/applications")
                        .session(session)
                        .param("status", "APPLIED")
                        .param("company", "north")
                        .param("search", "designer")
                        .param("sort", "oldest"))
                .andExpect(status().isOk())
                .andExpect(content().json("[]"));

        verify(service).list(EMAIL, ApplicationStatus.APPLIED,
                "north", "designer", "oldest");
    }

    @Test
    void validatesApplicationInputAndProtectsWritesWithCsrf() throws Exception {
        MockHttpSession session = authenticatedSession();
        CsrfDetails csrf = csrfDetails(session);

        mockMvc.perform(post("/api/v1/applications")
                        .session(csrf.session())
                        .header(csrf.headerName(), csrf.token())
                        .contentType("application/json")
                        .content("""
                                {
                                  "companyName":"",
                                  "jobTitle":"",
                                  "jobUrl":"javascript:alert(1)",
                                  "applicationDate":"2026-12-01",
                                  "status":"APPLIED",
                                  "visaSponsorshipStatus":"UNKNOWN"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.companyName").exists())
                .andExpect(jsonPath("$.fieldErrors.jobTitle").exists())
                .andExpect(jsonPath("$.fieldErrors.jobUrl").exists());
    }

    @Test
    void updatesStatusUsingTheAuthenticatedIdentity() throws Exception {
        MockHttpSession session = authenticatedSession();
        CsrfDetails csrf = csrfDetails(session);
        UUID id = UUID.randomUUID();
        ApplicationResponse response = applicationResponse(id, ApplicationStatus.INTERVIEW);
        when(service.updateStatus(EMAIL, id, ApplicationStatus.INTERVIEW))
                .thenReturn(response);

        mockMvc.perform(patch("/api/v1/applications/{id}/status", id)
                        .session(csrf.session())
                        .header(csrf.headerName(), csrf.token())
                        .contentType("application/json")
                        .content("""
                                {"status":"INTERVIEW"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("INTERVIEW"));

        verify(service).updateStatus(EMAIL, id, ApplicationStatus.INTERVIEW);
    }

    @Test
    void returnsStatisticsForTheAuthenticatedIdentity() throws Exception {
        MockHttpSession session = authenticatedSession();
        when(service.dashboard(EMAIL)).thenReturn(new DashboardResponse(
                0, 0, 0, 0, 0, 0,
                List.of(), List.of(), List.of(), List.of()));

        mockMvc.perform(get("/api/v1/dashboard").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalApplications").value(0))
                .andExpect(jsonPath("$.applicationActivity").isArray());

        verify(service).dashboard(EMAIL);
    }

    private MockHttpSession authenticatedSession() throws Exception {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(
                new UserAccount(EMAIL, passwordEncoder.encode(PASSWORD))));
        CsrfDetails csrf = csrfDetails(null);
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .session(csrf.session())
                        .header(csrf.headerName(), csrf.token())
                        .param("email", EMAIL)
                        .param("password", PASSWORD))
                .andExpect(status().isNoContent())
                .andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    private CsrfDetails csrfDetails(MockHttpSession session) throws Exception {
        MockHttpServletRequestBuilder request = get("/api/v1/auth/csrf");
        if (session != null) {
            request.session(session);
        }
        MvcResult result = mockMvc.perform(request)
                .andExpect(status().isOk())
                .andReturn();
        JsonNode payload = objectMapper.readTree(
                result.getResponse().getContentAsString());
        return new CsrfDetails(
                payload.get("headerName").asText(),
                payload.get("token").asText(),
                (MockHttpSession) result.getRequest().getSession(false));
    }

    private static ApplicationResponse applicationResponse(
            UUID id, ApplicationStatus status) {
        return new ApplicationResponse(
                id,
                "Northstar",
                "Product Designer",
                null,
                null,
                "Remote",
                null,
                null,
                LocalDate.of(2026, 12, 20),
                status,
                null,
                null,
                null,
                null,
                null,
                VisaSponsorshipStatus.UNKNOWN,
                null,
                Instant.parse("2026-12-20T00:00:00Z"),
                Instant.parse("2026-12-20T00:00:00Z"));
    }

    private record CsrfDetails(
            String headerName, String token, MockHttpSession session) {
    }
}
