package com.protectyou.claims.repairer;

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

@Entity
@Table(name = "repairers")
public class Repairer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", length = 120, nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "market_code", length = 8, nullable = false)
    private MarketCode marketCode;

    @Column(name = "specialty", length = 20, nullable = false)
    private String specialty;

    @Column(name = "email", length = 160, nullable = false)
    private String email;

    @Column(name = "phone", length = 40, nullable = false)
    private String phone;

    @Column(name = "sla_response_hours", nullable = false)
    private Integer slaResponseHours;

    @Column(name = "rating", precision = 3, scale = 2, nullable = false)
    private BigDecimal rating;

    protected Repairer() {
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public MarketCode getMarketCode() {
        return marketCode;
    }

    public String getSpecialty() {
        return specialty;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public Integer getSlaResponseHours() {
        return slaResponseHours;
    }

    public BigDecimal getRating() {
        return rating;
    }
}
