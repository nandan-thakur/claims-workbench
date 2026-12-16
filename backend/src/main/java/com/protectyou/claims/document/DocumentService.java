package com.protectyou.claims.document;

import com.protectyou.claims.claim.Claim;
import com.protectyou.claims.claim.ClaimEvent;
import com.protectyou.claims.claim.ClaimEventRepository;
import com.protectyou.claims.claim.ClaimEventType;
import com.protectyou.claims.claim.ClaimRepository;
import com.protectyou.claims.common.BusinessRuleException;
import com.protectyou.claims.common.NotFoundException;
import com.protectyou.claims.security.CurrentUser;
import com.protectyou.claims.security.CurrentUserService;
import java.time.Instant;
import java.util.Set;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

@Service
public class DocumentService {

    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "application/pdf",
            "image/jpeg",
            "image/png",
            "image/webp",
            "text/plain",
            "text/csv",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    private final ClaimRepository claimRepository;
    private final ClaimDocumentRepository documentRepository;
    private final ClaimEventRepository eventRepository;
    private final LocalFileStorageService storageService;
    private final DocumentScanWorker scanWorker;
    private final CurrentUserService currentUserService;

    public DocumentService(
            ClaimRepository claimRepository,
            ClaimDocumentRepository documentRepository,
            ClaimEventRepository eventRepository,
            LocalFileStorageService storageService,
            DocumentScanWorker scanWorker,
            CurrentUserService currentUserService
    ) {
        this.claimRepository = claimRepository;
        this.documentRepository = documentRepository;
        this.eventRepository = eventRepository;
        this.storageService = storageService;
        this.scanWorker = scanWorker;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public ClaimDocument upload(Long claimId, MultipartFile file, DocumentCategory category, String uploadedBy) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Uploaded file must not be empty.");
        }
        String contentType = file.getContentType() != null ? file.getContentType() : "application/octet-stream";
        if (!ALLOWED_CONTENT_TYPES.contains(contentType)) {
            throw new BusinessRuleException("Unsupported document content type: " + contentType);
        }
        Claim claim = claimRepository.findById(claimId)
                .orElseThrow(() -> new NotFoundException("Claim not found: " + claimId));
        CurrentUser user = currentUserService.ensureClaimAccess(claim);

        String storageKey = storageService.store(claimId, file);
        try {
            Instant now = Instant.now();
            String actor = user.fullName();
            ClaimDocument doc = documentRepository.save(new ClaimDocument(
                    claimId,
                    file.getOriginalFilename() != null ? file.getOriginalFilename() : "document.bin",
                    contentType,
                    file.getSize(),
                    category,
                    storageKey,
                    ScanStatus.SCANNING,
                    actor,
                    now
            ));
            claim.touch(now);
            eventRepository.save(new ClaimEvent(
                    claimId,
                    ClaimEventType.DOCUMENT_UPLOADED,
                    actor,
                    "Uploaded " + category + " document '" + doc.getFileName() + "' (queued for AV scan).",
                    null,
                    now
            ));

            Long docId = doc.getId();
            if (TransactionSynchronizationManager.isActualTransactionActive()) {
                TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                    @Override
                    public void afterCommit() {
                        scanWorker.scanDocumentAsync(docId);
                    }
                });
            } else {
                scanWorker.scanDocumentAsync(docId);
            }
            return doc;
        } catch (RuntimeException ex) {
            storageService.deleteQuietly(storageKey);
            throw ex;
        }
    }

    @Transactional(readOnly = true)
    public DocumentDownload loadForDownload(Long claimId, Long documentId) {
        Claim claim = claimRepository.findById(claimId)
                .orElseThrow(() -> new NotFoundException("Claim not found: " + claimId));
        currentUserService.ensureClaimAccess(claim);
        ClaimDocument doc = documentRepository.findByIdAndClaimId(documentId, claimId)
                .orElseThrow(() -> new NotFoundException("Document not found: " + documentId));
        if (doc.getScanStatus() == ScanStatus.QUARANTINED) {
            throw new BusinessRuleException("Quarantined documents cannot be downloaded.");
        }
        return new DocumentDownload(doc, storageService.loadAsResource(doc));
    }

    @Transactional
    public void delete(Long claimId, Long documentId, String actor) {
        Claim claim = claimRepository.findById(claimId)
                .orElseThrow(() -> new NotFoundException("Claim not found: " + claimId));
        CurrentUser user = currentUserService.ensureClaimAccess(claim);
        ClaimDocument doc = documentRepository.findByIdAndClaimId(documentId, claimId)
                .orElseThrow(() -> new NotFoundException("Document not found: " + documentId));
        String storageKey = doc.getStorageKey();
        String fileName = doc.getFileName();
        documentRepository.delete(doc);

        Instant now = Instant.now();
        claim.touch(now);
        eventRepository.save(new ClaimEvent(
                claimId,
                ClaimEventType.DOCUMENT_DELETED,
                user.fullName(),
                "Deleted document '" + fileName + "'.",
                null,
                now
        ));

        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    storageService.deleteQuietly(storageKey);
                }
            });
        } else {
            storageService.deleteQuietly(storageKey);
        }
    }

    public record DocumentDownload(ClaimDocument document, Resource resource) {
    }
}
