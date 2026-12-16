package com.protectyou.claims.api.dto;

import java.math.BigDecimal;

public record WorkbenchSummaryDto(
        long openClaimsCount,
        long slaAtRiskCount,
        long slaBreachedCount,
        BigDecimal totalNetExposureUsd,
        long pendingRepairerCount
) {
}
