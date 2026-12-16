package com.protectyou.claims.claim;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

public interface ClaimRepository extends JpaRepository<Claim, Long>, JpaSpecificationExecutor<Claim> {

    @Override
    @EntityGraph(attributePaths = {"policy", "claimant", "assignedRepairer"})
    Page<Claim> findAll(Specification<Claim> spec, Pageable pageable);

    @EntityGraph(attributePaths = {"policy", "claimant", "assignedRepairer"})
    Optional<Claim> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"policy"})
    List<Claim> findAllByOrderBySlaDueAtAsc();

    @Query("SELECT DISTINCT c.assignedAdjuster FROM Claim c ORDER BY c.assignedAdjuster ASC")
    List<String> findDistinctAdjusters();
}
