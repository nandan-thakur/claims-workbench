package com.protectyou.claims.claim;

import com.protectyou.claims.common.BusinessRuleException;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class ClaimStateMachine {

    private static final Map<ClaimStatus, List<ClaimStatus>> ALLOWED_TRANSITIONS;

    static {
        Map<ClaimStatus, List<ClaimStatus>> map = new EnumMap<>(ClaimStatus.class);
        map.put(ClaimStatus.FNOL_RECEIVED, List.of(ClaimStatus.UNDER_REVIEW));
        map.put(ClaimStatus.UNDER_REVIEW, List.of(
                ClaimStatus.AWAITING_DOCUMENTS,
                ClaimStatus.REPAIR_AUTHORIZED,
                ClaimStatus.REJECTED));
        map.put(ClaimStatus.AWAITING_DOCUMENTS, List.of(
                ClaimStatus.UNDER_REVIEW,
                ClaimStatus.REJECTED));
        map.put(ClaimStatus.REPAIR_AUTHORIZED, List.of(ClaimStatus.IN_REPAIR));
        map.put(ClaimStatus.IN_REPAIR, List.of(ClaimStatus.SETTLEMENT_PENDING));
        map.put(ClaimStatus.SETTLEMENT_PENDING, List.of(ClaimStatus.SETTLED));
        map.put(ClaimStatus.SETTLED, List.of(ClaimStatus.CLOSED));
        map.put(ClaimStatus.CLOSED, List.of(ClaimStatus.UNDER_REVIEW));
        map.put(ClaimStatus.REJECTED, List.of());
        ALLOWED_TRANSITIONS = Map.copyOf(map);
    }

    public List<ClaimStatus> allowedNextStatuses(ClaimStatus current) {
        return ALLOWED_TRANSITIONS.getOrDefault(current, List.of());
    }

    public void validateTransition(ClaimStatus current, ClaimStatus target, String reason) {
        if (current == target) {
            throw new BusinessRuleException("Claim is already in status " + current + ".");
        }
        List<ClaimStatus> allowed = allowedNextStatuses(current);
        if (!allowed.contains(target)) {
            throw new BusinessRuleException(
                    "Invalid status transition from " + current + " to " + target + ". Allowed: " + allowed);
        }
        boolean reasonRequired = target == ClaimStatus.REJECTED
                || (current == ClaimStatus.CLOSED && target == ClaimStatus.UNDER_REVIEW);
        if (reasonRequired && (reason == null || reason.isBlank())) {
            throw new BusinessRuleException(
                    "A transition reason is required when moving from " + current + " to " + target + ".");
        }
    }
}
