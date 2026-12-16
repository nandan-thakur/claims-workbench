package com.protectyou.claims.policy;

import com.protectyou.claims.market.MarketCode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "policies")
public class Policy {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "policy_number", length = 40, nullable = false, unique = true)
    private String policyNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "market_code", length = 8, nullable = false)
    private MarketCode marketCode;

    @Enumerated(EnumType.STRING)
    @Column(name = "line_of_business", length = 20, nullable = false)
    private LineOfBusiness lineOfBusiness;

    @Column(name = "holder_name", length = 120, nullable = false)
    private String holderName;

    @Column(name = "holder_email", length = 160, nullable = false)
    private String holderEmail;

    @Column(name = "coverage_limit", precision = 14, scale = 2, nullable = false)
    private BigDecimal coverageLimit;

    @Column(name = "deductible", precision = 14, scale = 2, nullable = false)
    private BigDecimal deductible;

    @Column(name = "effective_from", nullable = false)
    private LocalDate effectiveFrom;

    @Column(name = "effective_to", nullable = false)
    private LocalDate effectiveTo;

    @Column(name = "status", length = 24, nullable = false)
    private String status;

    protected Policy() {
    }

    public Long getId() {
        return id;
    }

    public String getPolicyNumber() {
        return policyNumber;
    }

    public MarketCode getMarketCode() {
        return marketCode;
    }

    public LineOfBusiness getLineOfBusiness() {
        return lineOfBusiness;
    }

    public String getHolderName() {
        return holderName;
    }

    public String getHolderEmail() {
        return holderEmail;
    }

    public BigDecimal getCoverageLimit() {
        return coverageLimit;
    }

    public BigDecimal getDeductible() {
        return deductible;
    }

    public LocalDate getEffectiveFrom() {
        return effectiveFrom;
    }

    public LocalDate getEffectiveTo() {
        return effectiveTo;
    }

    public String getStatus() {
        return status;
    }
}
