package com.careeros.auth;

import java.util.Optional;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.web.server.ResponseStatusException;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@Import(SecurityConfig.class)
class AuthControllerTest {

    private static final String EMAIL = "member@example.com";
    private static final String PASSWORD = "a secure test password";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private RegistrationService registrationService;

    @MockitoBean
    private UserRepository userRepository;

    @Test
    void registersAnAccount() throws Exception {
        CsrfDetails csrf = csrfDetails(null);
        when(registrationService.register(EMAIL, PASSWORD))
                .thenReturn(new UserAccount(EMAIL, "encoded"));

        mockMvc.perform(post("/api/v1/auth/register")
                        .session(csrf.session())
                        .header(csrf.headerName(), csrf.token())
                        .contentType("application/json")
                        .content("""
                                {"email":"member@example.com","password":"a secure test password"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(content().json("""
                        {"email":"member@example.com"}
                        """, false));
    }

    @Test
    void rejectsDuplicateRegistration() throws Exception {
        CsrfDetails csrf = csrfDetails(null);
        when(registrationService.register(EMAIL, PASSWORD))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.CONFLICT, "Email is already registered"));

        mockMvc.perform(post("/api/v1/auth/register")
                        .session(csrf.session())
                        .header(csrf.headerName(), csrf.token())
                        .contentType("application/json")
                        .content("""
                                {"email":"member@example.com","password":"a secure test password"}
                                """))
                .andExpect(status().isConflict());
    }

    @Test
    void requiresCsrfForRegistration() throws Exception {
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType("application/json")
                        .content("""
                                {"email":"member@example.com","password":"a secure test password"}
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void signsInAndRestoresTheAuthenticatedSession() throws Exception {
        CsrfDetails csrf = csrfDetails(null);
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(
                new UserAccount(EMAIL, passwordEncoder.encode(PASSWORD))));

        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .session(csrf.session())
                        .header(csrf.headerName(), csrf.token())
                        .param("email", EMAIL)
                        .param("password", PASSWORD))
                .andExpect(status().isNoContent())
                .andReturn();

        MockHttpSession session =
                (MockHttpSession) loginResult.getRequest().getSession(false);
        mockMvc.perform(get("/api/v1/auth/me").session(session))
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        {"email":"member@example.com"}
                        """, false));
    }

    @Test
    void rejectsInvalidCredentials() throws Exception {
        CsrfDetails csrf = csrfDetails(null);
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.empty());

        mockMvc.perform(post("/api/v1/auth/login")
                        .session(csrf.session())
                        .header(csrf.headerName(), csrf.token())
                        .param("email", EMAIL)
                        .param("password", "wrong password"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deniesUnauthenticatedAccountAccess() throws Exception {
        mockMvc.perform(get("/api/v1/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void logoutInvalidatesTheAuthenticatedSession() throws Exception {
        CsrfDetails initialCsrf = csrfDetails(null);
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(
                new UserAccount(EMAIL, passwordEncoder.encode(PASSWORD))));

        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .session(initialCsrf.session())
                        .header(initialCsrf.headerName(), initialCsrf.token())
                        .param("email", EMAIL)
                        .param("password", PASSWORD))
                .andExpect(status().isNoContent())
                .andReturn();
        MockHttpSession session =
                (MockHttpSession) loginResult.getRequest().getSession(false);
        CsrfDetails csrf = csrfDetails(session);

        mockMvc.perform(post("/api/v1/auth/logout")
                        .session(csrf.session())
                        .header(csrf.headerName(), csrf.token()))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/v1/auth/me").session(session))
                .andExpect(status().isUnauthorized());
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

    private record CsrfDetails(
            String headerName, String token, MockHttpSession session) {
    }
}
