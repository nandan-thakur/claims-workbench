package com.protectyou.claims.api.dto;

import com.protectyou.claims.repairer.DispatchStatus;
import java.time.Instant;

public record RepairerMessageDto(
        Long id,
        String direction,
        String senderName,
        String subject,
        String body,
        DispatchStatus dispatchStatus,
        int attemptCount,
        String lastError,
        Instant createdAt,
        Instant dispatchedAt
) {
}
