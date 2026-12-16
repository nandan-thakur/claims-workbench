package com.protectyou.claims.market;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;

@Entity
@Table(name = "markets")
public class Market {

    @Id
    @Enumerated(EnumType.STRING)
    @Column(name = "code", length = 8, nullable = false)
    private MarketCode code;

    @Column(name = "name", length = 80, nullable = false)
    private String name;

    @Column(name = "currency", length = 8, nullable = false)
    private String currency;

    @Column(name = "fx_rate_to_usd", precision = 12, scale = 6, nullable = false)
    private BigDecimal fxRateToUsd;

    @Column(name = "sla_target_hours", nullable = false)
    private Integer slaTargetHours;

    protected Market() {
    }

    public MarketCode getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public String getCurrency() {
        return currency;
    }

    public BigDecimal getFxRateToUsd() {
        return fxRateToUsd;
    }

    public Integer getSlaTargetHours() {
        return slaTargetHours;
    }
}
