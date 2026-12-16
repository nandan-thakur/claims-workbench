package com.protectyou.claims.claim;

import com.protectyou.claims.market.MarketCode;
import com.protectyou.claims.policy.LineOfBusiness;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.jpa.domain.Specification;

public final class ClaimSpecifications {

    private ClaimSpecifications() {
    }

    public static Specification<Claim> filter(
            MarketCode marketCode,
            LineOfBusiness lineOfBusiness,
            ClaimStatus status,
            String adjuster,
            boolean slaAtRiskOnly,
            String search,
            Instant now
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (marketCode != null) {
                predicates.add(cb.equal(root.get("marketCode"), marketCode));
            }
            if (lineOfBusiness != null) {
                predicates.add(cb.equal(root.get("lineOfBusiness"), lineOfBusiness));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (adjuster != null && !adjuster.isBlank() && !"ALL".equalsIgnoreCase(adjuster.trim())) {
                predicates.add(cb.equal(cb.lower(root.get("assignedAdjuster")), adjuster.trim().toLowerCase()));
            }
            if (slaAtRiskOnly) {
                Instant riskCutoff = now.plus(24, ChronoUnit.HOURS);
                predicates.add(cb.lessThanOrEqualTo(root.get("slaDueAt"), riskCutoff));
                predicates.add(root.get("status").in(
                        ClaimStatus.FNOL_RECEIVED,
                        ClaimStatus.UNDER_REVIEW,
                        ClaimStatus.AWAITING_DOCUMENTS,
                        ClaimStatus.REPAIR_AUTHORIZED,
                        ClaimStatus.IN_REPAIR,
                        ClaimStatus.SETTLEMENT_PENDING
                ));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                var claimantJoin = root.join("claimant", JoinType.LEFT);
                var policyJoin = root.join("policy", JoinType.LEFT);
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("claimNumber")), pattern),
                        cb.like(cb.lower(root.get("incidentLocation")), pattern),
                        cb.like(cb.lower(claimantJoin.get("fullName")), pattern),
                        cb.like(cb.lower(policyJoin.get("policyNumber")), pattern)
                ));
            }

            if (query != null && query.getResultType() != Long.class && query.getResultType() != long.class) {
                var openOrder = cb.<Integer>selectCase()
                        .when(root.get("status").in(ClaimStatus.SETTLED, ClaimStatus.CLOSED, ClaimStatus.REJECTED), 1)
                        .otherwise(0);
                query.orderBy(
                        cb.asc(openOrder),
                        cb.asc(root.get("slaDueAt")),
                        cb.asc(root.get("id"))
                );
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
