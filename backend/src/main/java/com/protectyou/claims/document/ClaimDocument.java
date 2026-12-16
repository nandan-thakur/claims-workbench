package com.protectyou.claims.document;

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
@Table(name = "claim_documents")
public class ClaimDocument {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "claim_id", nullable = false)
    private Long claimId;

    @Column(name = "file_name", length = 255, nullable = false)
    private String fileName;

    @Column(name = "content_type", length = 120, nullable = false)
    private String contentType;

    @Column(name = "file_size_bytes", nullable = false)
    private Long fileSizeBytes;

    @Enumerated(EnumType.STRING)
    @Column(name = "category", length = 32, nullable = false)
    private DocumentCategory category;

    @Column(name = "storage_key", length = 255, nullable = false)
    private String storageKey;

    @Enumerated(EnumType.STRING)
    @Column(name = "scan_status", length = 24, nullable = false)
    private ScanStatus scanStatus;

    @Column(name = "uploaded_by", length = 120, nullable = false)
    private String uploadedBy;

    @Column(name = "uploaded_at", nullable = false)
    private Instant uploadedAt;

    protected ClaimDocument() {
    }

    public ClaimDocument(
            Long claimId,
            String fileName,
            String contentType,
            Long fileSizeBytes,
            DocumentCategory category,
            String storageKey,
            ScanStatus scanStatus,
            String uploadedBy,
            Instant uploadedAt
    ) {
        this.claimId = claimId;
        this.fileName = fileName;
        this.contentType = contentType;
        this.fileSizeBytes = fileSizeBytes;
        this.category = category;
        this.storageKey = storageKey;
        this.scanStatus = scanStatus;
        this.uploadedBy = uploadedBy;
        this.uploadedAt = uploadedAt;
    }

    public Long getId() {
        return id;
    }

    public Long getClaimId() {
        return claimId;
    }

    public String getFileName() {
        return fileName;
    }

    public String getContentType() {
        return contentType;
    }

    public Long getFileSizeBytes() {
        return fileSizeBytes;
    }

    public DocumentCategory getCategory() {
        return category;
    }

    public String getStorageKey() {
        return storageKey;
    }

    public ScanStatus getScanStatus() {
        return scanStatus;
    }

    public void setScanStatus(ScanStatus scanStatus) {
        this.scanStatus = scanStatus;
    }

    public String getUploadedBy() {
        return uploadedBy;
    }

    public Instant getUploadedAt() {
        return uploadedAt;
    }
}
