package com.protectyou.claims.api;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:protectyou_sec_test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH"
})
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class SecurityAndBootstrapIntegrationTest {

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private ObjectMapper objectMapper;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext)
                .apply(springSecurity())
                .build();
    }

    @Test
    void enforcesEmptyInitialStateThenSeedsAndBlocksDuplicateSeed() throws Exception {
        mockMvc.perform(get("/api/v1/bootstrap/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.initialized").value(false))
                .andExpect(jsonPath("$.userCount").value(0))
                .andExpect(jsonPath("$.claimCount").value(0));

        // Unauthenticated requests to protected APIs must return 401
        mockMvc.perform(get("/api/v1/claims"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/bootstrap/seed-demo"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.initialized").value(true))
                .andExpect(jsonPath("$.adminCredentials.username").value("admin"))
                .andExpect(jsonPath("$.adminCredentials.temporaryPassword").isNotEmpty())
                .andExpect(jsonPath("$.adjusterCount").value(2))
                .andExpect(jsonPath("$.seededClaimCount").value(14));

        // Re-seeding once initialized must return 409 Conflict
        mockMvc.perform(post("/api/v1/bootstrap/seed-demo"))
                .andExpect(status().isConflict());
    }

    @Test
    void enforcesAdminAndAdjusterRbacImpersonationAndCredentialManagement() throws Exception {
        var seedRes = mockMvc.perform(post("/api/v1/bootstrap/seed-demo"))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode seedNode = objectMapper.readTree(seedRes.getResponse().getContentAsString());
        String adminUser = seedNode.path("adminCredentials").path("username").asText();
        String adminPass = seedNode.path("adminCredentials").path("temporaryPassword").asText();

        String adminToken = loginAndGetToken(adminUser, adminPass);

        // Admin lists both seeded adjusters
        var adjRes = mockMvc.perform(get("/api/v1/admin/adjusters")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andReturn();
        JsonNode adjusters = objectMapper.readTree(adjRes.getResponse().getContentAsString());
        long sarahId = -1;
        for (JsonNode adj : adjusters) {
            if ("Sarah Chen".equals(adj.path("fullName").asText())) {
                sarahId = adj.path("id").asLong();
            }
        }

        // Admin resets Sarah Chen's password and receives a temporary credential
        var resetRes = mockMvc.perform(post("/api/v1/admin/adjusters/" + sarahId + "/reset-password")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("sarah.chen"))
                .andExpect(jsonPath("$.temporaryPassword").isNotEmpty())
                .andReturn();
        String sarahPass = objectMapper.readTree(resetRes.getResponse().getContentAsString())
                .path("temporaryPassword").asText();

        // Admin can also impersonate Sarah Chen directly
        mockMvc.perform(post("/api/v1/admin/impersonate/" + sarahId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.fullName").value("Sarah Chen"))
                .andExpect(jsonPath("$.user.impersonatedBy").value("admin"));

        // Admin creates a third adjuster
        mockMvc.perform(post("/api/v1/admin/adjusters")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "username": "alex.rivera",
                                  "email": "alex.rivera@protectyou.com",
                                  "fullName": "Alex Rivera",
                                  "assignedMarkets": "US,UK"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.username").value("alex.rivera"))
                .andExpect(jsonPath("$.temporaryPassword").isNotEmpty());

        // Adjuster logs in manually using issued credentials
        String sarahToken = loginAndGetToken("sarah.chen", sarahPass);

        // Adjuster sees only claims assigned to Sarah Chen
        mockMvc.perform(get("/api/v1/claims")
                        .header("Authorization", "Bearer " + sarahToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].assignedAdjuster", everyItem(is("Sarah Chen"))));

        // Adjuster can access her own claim (id=1)
        mockMvc.perform(get("/api/v1/claims/1")
                        .header("Authorization", "Bearer " + sarahToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assignedAdjuster").value("Sarah Chen"));

        // Adjuster is blocked (403) from Marcus Vance's claim (id=4) and from /admin/**
        mockMvc.perform(get("/api/v1/claims/4")
                        .header("Authorization", "Bearer " + sarahToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/admin/adjusters")
                        .header("Authorization", "Bearer " + sarahToken))
                .andExpect(status().isForbidden());

        // Admin can reassign claim 4 to Sarah Chen
        mockMvc.perform(patch("/api/v1/claims/4/adjuster")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "assignedAdjuster": "Sarah Chen",
                                  "version": 2
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assignedAdjuster").value("Sarah Chen"));

        // Now Sarah Chen can access claim 4
        mockMvc.perform(get("/api/v1/claims/4")
                        .header("Authorization", "Bearer " + sarahToken))
                .andExpect(status().isOk());

        // Admin workbench summary supports global, adjuster-filtered, market-filtered, and combined queries
        mockMvc.perform(get("/api/v1/workbench/summary")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.openClaimsCount").isNumber());

        mockMvc.perform(get("/api/v1/workbench/summary")
                        .param("adjuster", "Marcus Vance")
                        .param("marketCode", "UK")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pendingRepairerCount").isNumber());
    }

    private String loginAndGetToken(String usernameOrEmail, String password) throws Exception {
        var res = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                Map.of("usernameOrEmail", usernameOrEmail, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString())
                .path("accessToken").asText();
    }
}
