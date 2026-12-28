package com.careeros.system;

import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class SystemControllerTest {

    @Test
    void returnsFoundationMetadata() throws Exception {
        MockMvcBuilders.standaloneSetup(new SystemController()).build()
                .perform(get("/api/v1/system"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(jsonPath("$.service").value("CareerOS"))
                .andExpect(jsonPath("$.phase").value("foundation"));
    }

    @Test
    void unknownEndpointReturnsNotFound() throws Exception {
        MockMvcBuilders.standaloneSetup(new SystemController()).build()
                .perform(get("/api/v1/unknown"))
                .andExpect(status().isNotFound());
    }
}
