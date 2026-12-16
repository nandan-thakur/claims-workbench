package com.protectyou.claims.api.dto;

import com.protectyou.claims.claim.ClaimPriority;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateClaimRequest(
        @NotNull Long policyId,
        @NotBlank String claimantName,
        @NotBlank @Email String claimantEmail,
        String claimantPhone,
        @NotNull LocalDate incidentDate,
        @NotBlank String incidentLocation,
        @NotBlank String incidentSummary,
        @NotNull ClaimPriority priority,
        @NotNull @DecimalMin("0.00") BigDecimal initialReserve,
        @NotBlank String assignedAdjuster
) {
}
