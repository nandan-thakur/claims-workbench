package com.protectyou.claims.repairer;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "repairer_messages")
public class RepairerMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "claim_id", nullable = false)
    private Long claimId;

    @Column(name = "repairer_id", nullable = false)
    private Long repairerId;

    @Enumerated(EnumType.STRING)
    @Column(name = "direction", length = 16, nullable = false)
    private MessageDirection direction;

    @Column(name = "sender_name", length = 120, nullable = false)
    private String senderName;

    @Column(name = "subject", length = 200, nullable = false)
    private String subject;

    @Column(name = "body", nullable = false)
    private String body;

    @Enumerated(EnumType.STRING)
    @Column(name = "dispatch_status", length = 24, nullable = false)
    private DispatchStatus dispatchStatus;

    @Column(name = "attempt_count", nullable = false)
    private Integer attemptCount = 0;

    @Column(name = "last_error")
    private String lastError;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "dispatched_at")
    private Instant dispatchedAt;

    protected RepairerMessage() {
    }

    public RepairerMessage(
            Long claimId,
            Long repairerId,
            MessageDirection direction,
            String senderName,
            String subject,
            String body,
            DispatchStatus dispatchStatus,
            Integer attemptCount,
            Instant createdAt,
            Instant dispatchedAt
    ) {
        this.claimId = claimId;
        this.repairerId = repairerId;
        this.direction = direction;
        this.senderName = senderName;
        this.subject = subject;
        this.body = body;
        this.dispatchStatus = dispatchStatus;
        this.attemptCount = attemptCount;
        this.createdAt = createdAt;
        this.dispatchedAt = dispatchedAt;
    }

    public Long getId() {
        return id;
    }

    public Long getClaimId() {
        return claimId;
    }

    public Long getRepairerId() {
        return repairerId;
    }

    public MessageDirection getDirection() {
        return direction;
    }

    public String getSenderName() {
        return senderName;
    }

    public String getSubject() {
        return subject;
    }

    public String getBody() {
        return body;
    }

    public DispatchStatus getDispatchStatus() {
        return dispatchStatus;
    }

    public void setDispatchStatus(DispatchStatus dispatchStatus) {
        this.dispatchStatus = dispatchStatus;
    }

    public Integer getAttemptCount() {
        return attemptCount;
    }

    public void setAttemptCount(Integer attemptCount) {
        this.attemptCount = attemptCount;
    }

    public String getLastError() {
        return lastError;
    }

    public void setLastError(String lastError) {
        this.lastError = lastError;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getDispatchedAt() {
        return dispatchedAt;
    }

    public void setDispatchedAt(Instant dispatchedAt) {
        this.dispatchedAt = dispatchedAt;
    }
}
