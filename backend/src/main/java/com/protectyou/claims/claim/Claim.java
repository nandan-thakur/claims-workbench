package com.protectyou.claims.claim;

import com.protectyou.claims.claimant.Claimant;
import com.protectyou.claims.market.MarketCode;
import com.protectyou.claims.policy.LineOfBusiness;
import com.protectyou.claims.policy.Policy;
import com.protectyou.claims.repairer.Repairer;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "claims")
public class Claim {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "claim_number", length = 40, nullable = false, unique = true)
    private String claimNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "policy_id", nullable = false)
    private Policy policy;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "claimant_id", nullable = false)
    private Claimant claimant;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_repairer_id")
    private Repairer assignedRepairer;

    @Enumerated(EnumType.STRING)
    @Column(name = "market_code", length = 8, nullable = false)
    private MarketCode marketCode;

    @Enumerated(EnumType.STRING)
    @Column(name = "line_of_business", length = 20, nullable = false)
    private LineOfBusiness lineOfBusiness;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", length = 32, nullable = false)
    private ClaimStatus status;

    @Enumerated(EnumType.STRING)
    @Column(name = "priority", length = 16, nullable = false)
    private ClaimPriority priority;

    @Column(name = "assigned_adjuster", length = 120, nullable = false)
    private String assignedAdjuster;

    @Column(name = "incident_date", nullable = false)
    private LocalDate incidentDate;

    @Column(name = "reported_at", nullable = false)
    private Instant reportedAt;

    @Column(name = "sla_due_at", nullable = false)
    private Instant slaDueAt;

    @Column(name = "incident_location", length = 200, nullable = false)
    private String incidentLocation;

    @Column(name = "incident_summary", nullable = false)
    private String incidentSummary;

    @Column(name = "currency", length = 8, nullable = false)
    private String currency;

    @Column(name = "gross_reserve", precision = 14, scale = 2, nullable = false)
    private BigDecimal grossReserve;

    @Column(name = "paid_to_date", precision = 14, scale = 2, nullable = false)
    private BigDecimal paidToDate = BigDecimal.ZERO;

    @Column(name = "deductible_applied", precision = 14, scale = 2, nullable = false)
    private BigDecimal deductibleApplied = BigDecimal.ZERO;

    @Version
    @Column(name = "version", nullable = false)
    private Long version = 0L;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Claim() {
    }

    public Claim(
            String claimNumber,
            Policy policy,
            Claimant claimant,
            ClaimPriority priority,
            String assignedAdjuster,
            LocalDate incidentDate,
            Instant reportedAt,
            Instant slaDueAt,
            String incidentLocation,
            String incidentSummary,
            String currency,
            BigDecimal grossReserve,
            BigDecimal deductibleApplied
    ) {
        this.claimNumber = claimNumber;
        this.policy = policy;
        this.claimant = claimant;
        this.marketCode = policy.getMarketCode();
        this.lineOfBusiness = policy.getLineOfBusiness();
        this.status = ClaimStatus.FNOL_RECEIVED;
        this.priority = priority;
        this.assignedAdjuster = assignedAdjuster;
        this.incidentDate = incidentDate;
        this.reportedAt = reportedAt;
        this.slaDueAt = slaDueAt;
        this.incidentLocation = incidentLocation;
        this.incidentSummary = incidentSummary;
        this.currency = currency;
        this.grossReserve = grossReserve;
        this.paidToDate = BigDecimal.ZERO;
        this.deductibleApplied = deductibleApplied;
        this.createdAt = reportedAt;
        this.updatedAt = reportedAt;
    }

    public Long getId() {
        return id;
    }

    public String getClaimNumber() {
        return claimNumber;
    }

    public Policy getPolicy() {
        return policy;
    }

    public Claimant getClaimant() {
        return claimant;
    }

    public Repairer getAssignedRepairer() {
        return assignedRepairer;
    }

    public void setAssignedRepairer(Repairer assignedRepairer) {
        this.assignedRepairer = assignedRepairer;
    }

    public MarketCode getMarketCode() {
        return marketCode;
    }

    public LineOfBusiness getLineOfBusiness() {
        return lineOfBusiness;
    }

    public ClaimStatus getStatus() {
        return status;
    }

    public void setStatus(ClaimStatus status) {
        this.status = status;
    }

    public ClaimPriority getPriority() {
        return priority;
    }

    public String getAssignedAdjuster() {
        return assignedAdjuster;
    }

    public void setAssignedAdjuster(String assignedAdjuster) {
        this.assignedAdjuster = assignedAdjuster;
    }

    public LocalDate getIncidentDate() {
        return incidentDate;
    }

    public Instant getReportedAt() {
        return reportedAt;
    }

    public Instant getSlaDueAt() {
        return slaDueAt;
    }

    public String getIncidentLocation() {
        return incidentLocation;
    }

    public String getIncidentSummary() {
        return incidentSummary;
    }

    public String getCurrency() {
        return currency;
    }

    public BigDecimal getGrossReserve() {
        return grossReserve;
    }

    public void setGrossReserve(BigDecimal grossReserve) {
        this.grossReserve = grossReserve;
    }

    public BigDecimal getPaidToDate() {
        return paidToDate;
    }

    public void setPaidToDate(BigDecimal paidToDate) {
        this.paidToDate = paidToDate;
    }

    public BigDecimal getDeductibleApplied() {
        return deductibleApplied;
    }

    public void setDeductibleApplied(BigDecimal deductibleApplied) {
        this.deductibleApplied = deductibleApplied;
    }

    public Long getVersion() {
        return version;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void touch(Instant now) {
        this.updatedAt = now;
    }
}
