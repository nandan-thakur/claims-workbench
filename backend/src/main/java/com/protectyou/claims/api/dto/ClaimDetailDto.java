package com.protectyou.claims.api.dto;

import com.protectyou.claims.claim.ClaimPriority;
import com.protectyou.claims.claim.ClaimStatus;
import com.protectyou.claims.market.MarketCode;
import com.protectyou.claims.policy.LineOfBusiness;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record ClaimDetailDto(
        Long id,
        String claimNumber,
        MarketCode marketCode,
        LineOfBusiness lineOfBusiness,
        ClaimStatus status,
        List<ClaimStatus> allowedNextStatuses,
        ClaimPriority priority,
        String assignedAdjuster,
        LocalDate incidentDate,
        Instant reportedAt,
        Instant slaDueAt,
        boolean slaBreached,
        String incidentLocation,
        String incidentSummary,
        String currency,
        BigDecimal grossReserve,
        BigDecimal paidToDate,
        BigDecimal deductibleApplied,
        BigDecimal netOutstandingExposure,
        BigDecimal coverageRemaining,
        boolean overLimitWarning,
        BigDecimal netExposureUsd,
        Long version,
        ReferenceDataDto.PolicySummaryDto policy,
        ClaimantDto claimant,
        ReferenceDataDto.RepairerDto assignedRepairer,
        List<ClaimEventDto> events,
        List<ClaimDocumentDto> documents,
        List<RepairerMessageDto> messages
) {
    public record ClaimantDto(
            Long id,
            String fullName,
            String email,
            String phone,
            String preferredContact
    ) {
    }

    public record ClaimEventDto(
            Long id,
            String eventType,
            String actor,
            String summary,
            Instant createdAt
    ) {
    }
}
