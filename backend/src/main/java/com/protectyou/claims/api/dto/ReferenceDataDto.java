package com.protectyou.claims.api.dto;

import com.protectyou.claims.market.MarketCode;
import com.protectyou.claims.policy.LineOfBusiness;
import java.math.BigDecimal;
import java.util.List;

public record ReferenceDataDto(
        List<MarketDto> markets,
        List<RepairerDto> repairers,
        List<PolicySummaryDto> policies,
        List<String> adjusters
) {
    public record MarketDto(
            MarketCode code,
            String name,
            String currency,
            BigDecimal fxRateToUsd,
            int slaTargetHours
    ) {
    }

    public record RepairerDto(
            Long id,
            String name,
            MarketCode marketCode,
            String specialty,
            String email,
            String phone,
            int slaResponseHours
    ) {
    }

    public record PolicySummaryDto(
            Long id,
            String policyNumber,
            MarketCode marketCode,
            LineOfBusiness lineOfBusiness,
            String holderName,
            BigDecimal coverageLimit,
            BigDecimal deductible,
            String status
    ) {
    }
}
