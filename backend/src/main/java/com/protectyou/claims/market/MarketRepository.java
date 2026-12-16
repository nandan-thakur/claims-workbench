package com.protectyou.claims.market;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MarketRepository extends JpaRepository<Market, MarketCode> {
}
