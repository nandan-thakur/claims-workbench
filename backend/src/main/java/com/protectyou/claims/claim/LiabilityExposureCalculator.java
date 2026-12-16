package com.protectyou.claims.claim;

import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.stereotype.Component;

@Component
public class LiabilityExposureCalculator {

    public record ExposureSnapshot(
            BigDecimal netOutstandingExposure,
            BigDecimal coverageRemaining,
            boolean overLimitWarning,
            BigDecimal netExposureUsd
    ) {
    }

    public ExposureSnapshot calculate(
            BigDecimal grossReserve,
            BigDecimal paidToDate,
            BigDecimal deductibleApplied,
            BigDecimal policyCoverageLimit,
            BigDecimal fxRateToUsd
    ) {
        BigDecimal reserve = nonNull(grossReserve);
        BigDecimal paid = nonNull(paidToDate);
        BigDecimal deductible = nonNull(deductibleApplied);
        BigDecimal limit = nonNull(policyCoverageLimit);
        BigDecimal fx = fxRateToUsd != null ? fxRateToUsd : BigDecimal.ONE;

        BigDecimal rawNet = reserve.subtract(paid).subtract(deductible);
        BigDecimal netOutstanding = rawNet.compareTo(BigDecimal.ZERO) < 0
                ? BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
                : rawNet.setScale(2, RoundingMode.HALF_UP);

        BigDecimal coverageRemaining = limit.subtract(reserve).setScale(2, RoundingMode.HALF_UP);
        boolean overLimit = reserve.compareTo(limit) > 0;
        BigDecimal netUsd = netOutstanding.multiply(fx).setScale(2, RoundingMode.HALF_UP);

        return new ExposureSnapshot(netOutstanding, coverageRemaining, overLimit, netUsd);
    }

    private BigDecimal nonNull(BigDecimal value) {
        return value != null ? value : BigDecimal.ZERO;
    }
}
