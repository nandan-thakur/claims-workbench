package com.protectyou.claims.document;

import com.protectyou.claims.claim.ClaimEvent;
import com.protectyou.claims.claim.ClaimEventRepository;
import com.protectyou.claims.claim.ClaimEventType;
import java.time.Instant;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class DocumentScanWorker {

    private final ClaimDocumentRepository documentRepository;
    private final ClaimEventRepository eventRepository;
    private final long scanDelayMs;

    public DocumentScanWorker(
            ClaimDocumentRepository documentRepository,
            ClaimEventRepository eventRepository,
            @Value("${claims.async.scan-delay-ms:1200}") long scanDelayMs
    ) {
        this.documentRepository = documentRepository;
        this.eventRepository = eventRepository;
        this.scanDelayMs = scanDelayMs;
    }

    @Async("claimsAsyncExecutor")
    @Transactional
    public void scanDocumentAsync(Long documentId) {
        sleepQuietly(scanDelayMs);
        documentRepository.findById(documentId).ifPresent(doc -> {
            if (doc.getScanStatus() != ScanStatus.SCANNING) {
                return;
            }
            boolean quarantined = doc.getFileName().toLowerCase(Locale.ROOT).contains("eicar");
            ScanStatus result = quarantined ? ScanStatus.QUARANTINED : ScanStatus.VERIFIED;
            doc.setScanStatus(result);
            documentRepository.save(doc);

            eventRepository.save(new ClaimEvent(
                    doc.getClaimId(),
                    ClaimEventType.DOCUMENT_SCANNED,
                    "AV Scanner Worker",
                    "Document '" + doc.getFileName() + "' scan completed: " + result + ".",
                    null,
                    Instant.now()
            ));
        });
    }

    private void sleepQuietly(long millis) {
        if (millis <= 0) {
            return;
        }
        try {
            Thread.sleep(millis);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        }
    }
}
