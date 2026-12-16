package com.protectyou.claims.api.dto;

import com.protectyou.claims.document.DocumentCategory;
import com.protectyou.claims.document.ScanStatus;
import java.time.Instant;

public record ClaimDocumentDto(
        Long id,
        String fileName,
        String contentType,
        long fileSizeBytes,
        DocumentCategory category,
        ScanStatus scanStatus,
        String uploadedBy,
        Instant uploadedAt
) {
}
