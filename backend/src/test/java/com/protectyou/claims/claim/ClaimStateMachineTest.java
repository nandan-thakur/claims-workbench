package com.protectyou.claims.claim;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.protectyou.claims.common.BusinessRuleException;
import org.junit.jupiter.api.Test;

class ClaimStateMachineTest {

    private final ClaimStateMachine stateMachine = new ClaimStateMachine();

    @Test
    void allowsHappyPathLifecycleTransitions() {
        assertThatCode(() -> stateMachine.validateTransition(ClaimStatus.FNOL_RECEIVED, ClaimStatus.UNDER_REVIEW, null))
                .doesNotThrowAnyException();
        assertThatCode(() -> stateMachine.validateTransition(ClaimStatus.UNDER_REVIEW, ClaimStatus.REPAIR_AUTHORIZED, null))
                .doesNotThrowAnyException();
        assertThatCode(() -> stateMachine.validateTransition(ClaimStatus.SETTLEMENT_PENDING, ClaimStatus.SETTLED, null))
                .doesNotThrowAnyException();
    }

    @Test
    void rejectsIllegalSkippingTransitions() {
        assertThatThrownBy(() -> stateMachine.validateTransition(ClaimStatus.FNOL_RECEIVED, ClaimStatus.SETTLED, null))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("Invalid status transition");
    }

    @Test
    void requiresReasonForRejectionAndReopen() {
        assertThatThrownBy(() -> stateMachine.validateTransition(ClaimStatus.UNDER_REVIEW, ClaimStatus.REJECTED, "  "))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("reason is required");

        assertThatThrownBy(() -> stateMachine.validateTransition(ClaimStatus.CLOSED, ClaimStatus.UNDER_REVIEW, null))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("reason is required");

        assertThatCode(() -> stateMachine.validateTransition(ClaimStatus.CLOSED, ClaimStatus.UNDER_REVIEW, "New third-party invoice received"))
                .doesNotThrowAnyException();
    }

    @Test
    void returnsNoNextStatusesForRejectedTerminalState() {
        assertThat(stateMachine.allowedNextStatuses(ClaimStatus.REJECTED)).isEmpty();
    }
}
