package com.protectyou.claims.api.dto;

import com.protectyou.claims.claim.ClaimStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public final class ClaimActionRequests {

    private ClaimActionRequests() {
    }

    public record UpdateClaimStatusRequest(
            @NotNull ClaimStatus targetStatus,
            String reason,
            @NotBlank String actor,
            @NotNull Long version
    ) {
    }

    public record UpdateExposureRequest(
            @NotNull @DecimalMin("0.00") BigDecimal grossReserve,
            @NotNull @DecimalMin("0.00") BigDecimal paidToDate,
            @NotNull @DecimalMin("0.00") BigDecimal deductibleApplied,
            String reason,
            @NotBlank String actor,
            @NotNull Long version
    ) {
    }

    public record AssignRepairerRequest(
            @NotNull Long repairerId,
            @NotBlank String actor,
            @NotNull Long version
    ) {
    }

    public record SendRepairerMessageRequest(
            @NotBlank String subject,
            @NotBlank String body,
            @NotBlank String senderName
    ) {
    }

    public record SimulateInboundReplyRequest(
            @NotBlank String subject,
            @NotBlank String body
    ) {
    }
}
