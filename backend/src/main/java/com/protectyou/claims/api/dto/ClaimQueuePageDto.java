package com.protectyou.claims.api.dto;

import com.protectyou.claims.claim.ClaimPriority;
import com.protectyou.claims.claim.ClaimStatus;
import com.protectyou.claims.market.MarketCode;
import com.protectyou.claims.policy.LineOfBusiness;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record ClaimQueuePageDto(
        List<ClaimQueueItemDto> items,
        long totalItems,
        int page,
        int size,
        int totalPages
) {
    public record ClaimQueueItemDto(
            Long id,
            String claimNumber,
            MarketCode marketCode,
            LineOfBusiness lineOfBusiness,
            ClaimStatus status,
            ClaimPriority priority,
            String claimantName,
            String policyNumber,
            String assignedAdjuster,
            String currency,
            BigDecimal netOutstandingExposure,
            boolean overLimitWarning,
            Instant slaDueAt,
            boolean slaBreached,
            Instant updatedAt,
            Long version
    ) {
    }
}
