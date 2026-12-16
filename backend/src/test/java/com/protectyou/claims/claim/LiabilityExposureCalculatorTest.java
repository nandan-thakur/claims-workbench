package com.protectyou.claims.claim;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class LiabilityExposureCalculatorTest {

    private final LiabilityExposureCalculator calculator = new LiabilityExposureCalculator();

    @Test
    void calculatesNetExposureAndUsdEquivalentWithinLimit() {
        var snapshot = calculator.calculate(
                new BigDecimal("26800.00"),
                new BigDecimal("5000.00"),
                new BigDecimal("1000.00"),
                new BigDecimal("60000.00"),
                new BigDecimal("1.270000")
        );

        assertThat(snapshot.netOutstandingExposure()).isEqualByComparingTo("20800.00");
        assertThat(snapshot.coverageRemaining()).isEqualByComparingTo("33200.00");
        assertThat(snapshot.overLimitWarning()).isFalse();
        assertThat(snapshot.netExposureUsd()).isEqualByComparingTo("26416.00");
    }

    @Test
    void floorsNetExposureAtZeroWhenPaidAndDeductibleExceedReserve() {
        var snapshot = calculator.calculate(
                new BigDecimal("1000.00"),
                new BigDecimal("800.00"),
                new BigDecimal("500.00"),
                new BigDecimal("50000.00"),
                BigDecimal.ONE
        );

        assertThat(snapshot.netOutstandingExposure()).isEqualByComparingTo("0.00");
        assertThat(snapshot.overLimitWarning()).isFalse();
    }

    @Test
    void flagsOverLimitWarningWhenReserveExceedsCoverageLimit() {
        var snapshot = calculator.calculate(
                new BigDecimal("48500.00"),
                new BigDecimal("4200.00"),
                new BigDecimal("500.00"),
                new BigDecimal("45000.00"),
                new BigDecimal("1.270000")
        );

        assertThat(snapshot.overLimitWarning()).isTrue();
        assertThat(snapshot.coverageRemaining()).isEqualByComparingTo("-3500.00");
    }
}
