package com.protectyou.claims.api;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest
@ActiveProfiles("test")
class ClaimWorkbenchIntegrationTest {

    @Autowired
    private WebApplicationContext webApplicationContext;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext).build();
    }

    @Test
    void listsQueueFilteredByMarketAndReturnsSummary() throws Exception {
        mockMvc.perform(get("/api/v1/workbench/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.openClaimsCount").value(greaterThanOrEqualTo(10)))
                .andExpect(jsonPath("$.totalNetExposureUsd").isNumber());

        mockMvc.perform(get("/api/v1/claims"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].claimNumber").value("CLM-UK-2026-0101"))
                .andExpect(jsonPath("$.items[0].status").value("UNDER_REVIEW"));

        mockMvc.perform(get("/api/v1/claims").param("marketCode", "UK").param("lineOfBusiness", "MOTOR"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.items[0].marketCode").value("UK"))
                .andExpect(jsonPath("$.items[0].currency").value("GBP"));

        mockMvc.perform(get("/api/v1/reference-data"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.markets", hasSize(6)));
    }

    @Test
    void enforcesOptimisticLockingAndAuditsStatusTransitions() throws Exception {
        // Claim 5 starts at FNOL_RECEIVED, version 0
        mockMvc.perform(patch("/api/v1/claims/5/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "targetStatus": "UNDER_REVIEW",
                                  "reason": "Initial triage complete",
                                  "actor": "Sarah Chen",
                                  "version": 0
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UNDER_REVIEW"))
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.events[0].eventType").value("STATUS_CHANGED"));

        // Stale version 0 must return 409 Conflict with current server version
        mockMvc.perform(patch("/api/v1/claims/5/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "targetStatus": "AWAITING_DOCUMENTS",
                                  "reason": "Stale client tab",
                                  "actor": "Marcus Vance",
                                  "version": 0
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.currentVersion").value(1))
                .andExpect(jsonPath("$.currentStatus").value("UNDER_REVIEW"));

        // Illegal state transition returns 422 Unprocessable Content
        mockMvc.perform(patch("/api/v1/claims/5/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "targetStatus": "SETTLED",
                                  "actor": "Sarah Chen",
                                  "version": 1
                                }
                                """))
                .andExpect(status().is(422));
    }

    @Test
    void createsFnolClaimAndUpdatesExposureWithOverLimitWarning() throws Exception {
        String createBody = """
                {
                  "policyId": 9,
                  "claimantName": "Jordan Ellis",
                  "claimantEmail": "jordan.ellis@example.com.au",
                  "claimantPhone": "+61 2 9000 1111",
                  "incidentDate": "2026-12-15",
                  "incidentLocation": "Sydney Harbour Tunnel",
                  "incidentSummary": "Minor rear-end impact in wet conditions.",
                  "priority": "MEDIUM",
                  "initialReserve": 5500.00,
                  "assignedAdjuster": "Sarah Chen"
                }
                """;

        var createResult = mockMvc.perform(post("/api/v1/claims")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.marketCode").value("AU"))
                .andExpect(jsonPath("$.currency").value("AUD"))
                .andExpect(jsonPath("$.status").value("FNOL_RECEIVED"))
                .andReturn();

        String responseJson = createResult.getResponse().getContentAsString();
        String idStr = extractFirstId(responseJson);

        // Update reserve above AU policy limit (50,000) to verify overLimitWarning
        mockMvc.perform(patch("/api/v1/claims/" + idStr + "/exposure")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "grossReserve": 54000.00,
                                  "paidToDate": 1000.00,
                                  "deductibleApplied": 750.00,
                                  "reason": "Updated structural chassis quote",
                                  "actor": "Sarah Chen",
                                  "version": 0
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.overLimitWarning").value(true))
                .andExpect(jsonPath("$.netOutstandingExposure").value(52250.00));
    }

    @Test
    void handlesDocumentUploadAsyncScanDownloadAndDelete() throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "repair-quote.txt",
                "text/plain",
                "Estimated OEM bumper repair GBP 2400".getBytes(StandardCharsets.UTF_8)
        );

        var uploadResult = mockMvc.perform(multipart("/api/v1/claims/2/documents")
                        .file(file)
                        .param("category", "ESTIMATE")
                        .param("uploadedBy", "Sarah Chen"))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.scanStatus").value("SCANNING"))
                .andReturn();

        String docId = extractFirstId(uploadResult.getResponse().getContentAsString());

        // Wait briefly for 25ms async AV scan worker to complete
        Thread.sleep(200);

        mockMvc.perform(get("/api/v1/claims/2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.documents[0].scanStatus").value("VERIFIED"));

        mockMvc.perform(get("/api/v1/claims/2/documents/" + docId + "/download"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "attachment; filename=\"repair-quote.txt\""));

        mockMvc.perform(delete("/api/v1/claims/2/documents/" + docId).param("actor", "Sarah Chen"))
                .andExpect(status().isNoContent());
    }

    @Test
    void queuesRepairerMessageSimulatesFailureRetriesAndReceivesInboundReply() throws Exception {
        var sendResult = mockMvc.perform(post("/api/v1/claims/2/messages")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "senderName": "Sarah Chen",
                                  "subject": "[SIMULATE_FAIL] Confirm strip-out invoice",
                                  "body": "Please upload final moisture readings."
                                }
                                """))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.dispatchStatus").value("QUEUED"))
                .andReturn();

        String msgId = extractFirstId(sendResult.getResponse().getContentAsString());

        // Wait for async worker to simulate HTTP 504 failure
        Thread.sleep(200);

        mockMvc.perform(post("/api/v1/claims/2/messages/" + msgId + "/retry"))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.dispatchStatus").value("QUEUED"));

        Thread.sleep(200);

        mockMvc.perform(post("/api/v1/claims/2/messages/simulate-inbound")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "subject": "Re: Confirm strip-out invoice",
                                  "body": "Moisture readings normal; invoice attached."
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.direction").value("INBOUND"))
                .andExpect(jsonPath("$.dispatchStatus").value("DELIVERED"));

        mockMvc.perform(get("/api/v1/claims/2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.messages[?(@.id == " + msgId + ")].dispatchStatus").value("DELIVERED"));
    }

    private String extractFirstId(String json) {
        Matcher matcher = Pattern.compile("\"id\":(\\d+)").matcher(json);
        if (!matcher.find()) {
            throw new IllegalStateException("No id field found in JSON: " + json);
        }
        return matcher.group(1);
    }
}
