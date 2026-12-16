package com.protectyou.claims.repairer;

import com.protectyou.claims.market.MarketCode;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RepairerMessageRepository extends JpaRepository<RepairerMessage, Long> {
    List<RepairerMessage> findByClaimIdOrderByCreatedAtAscIdAsc(Long claimId);
    Optional<RepairerMessage> findByIdAndClaimId(Long id, Long claimId);

    @Query("SELECT COUNT(DISTINCT m.claimId) FROM RepairerMessage m WHERE m.dispatchStatus IN ('QUEUED', 'DISPATCHED', 'FAILED')")
    long countClaimsWithPendingOrFailedMessages();

    @Query("SELECT COUNT(DISTINCT m.claimId) FROM RepairerMessage m JOIN Claim c ON c.id = m.claimId WHERE LOWER(c.assignedAdjuster) = LOWER(:adjuster) AND m.dispatchStatus IN ('QUEUED', 'DISPATCHED', 'FAILED')")
    long countClaimsWithPendingOrFailedMessagesForAdjuster(@Param("adjuster") String adjuster);

    @Query("SELECT COUNT(DISTINCT m.claimId) FROM RepairerMessage m JOIN Claim c ON c.id = m.claimId WHERE c.marketCode = :marketCode AND m.dispatchStatus IN ('QUEUED', 'DISPATCHED', 'FAILED')")
    long countClaimsWithPendingOrFailedMessagesForMarket(@Param("marketCode") MarketCode marketCode);

    @Query("SELECT COUNT(DISTINCT m.claimId) FROM RepairerMessage m JOIN Claim c ON c.id = m.claimId WHERE LOWER(c.assignedAdjuster) = LOWER(:adjuster) AND c.marketCode = :marketCode AND m.dispatchStatus IN ('QUEUED', 'DISPATCHED', 'FAILED')")
    long countClaimsWithPendingOrFailedMessagesForAdjusterAndMarket(@Param("adjuster") String adjuster, @Param("marketCode") MarketCode marketCode);
}
