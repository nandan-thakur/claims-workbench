package com.protectyou.claims.repairer;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface RepairerMessageRepository extends JpaRepository<RepairerMessage, Long> {
    List<RepairerMessage> findByClaimIdOrderByCreatedAtAscIdAsc(Long claimId);
    Optional<RepairerMessage> findByIdAndClaimId(Long id, Long claimId);

    @Query("SELECT COUNT(DISTINCT m.claimId) FROM RepairerMessage m WHERE m.dispatchStatus IN ('QUEUED', 'DISPATCHED', 'FAILED')")
    long countClaimsWithPendingOrFailedMessages();
}
