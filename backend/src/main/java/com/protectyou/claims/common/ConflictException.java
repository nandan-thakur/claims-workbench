package com.protectyou.claims.common;

import com.protectyou.claims.claim.ClaimStatus;

public class ConflictException extends RuntimeException {

    private final Long currentVersion;
    private final ClaimStatus currentStatus;

    public ConflictException(String message, Long currentVersion, ClaimStatus currentStatus) {
        super(message);
        this.currentVersion = currentVersion;
        this.currentStatus = currentStatus;
    }

    public Long getCurrentVersion() {
        return currentVersion;
    }

    public ClaimStatus getCurrentStatus() {
        return currentStatus;
    }
}
