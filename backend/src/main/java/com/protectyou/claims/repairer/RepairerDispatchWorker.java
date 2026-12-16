package com.protectyou.claims.repairer;

import com.protectyou.claims.claim.ClaimEvent;
import com.protectyou.claims.claim.ClaimEventRepository;
import com.protectyou.claims.claim.ClaimEventType;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

@Component
public class RepairerDispatchWorker {

    private final RepairerMessageRepository messageRepository;
    private final ClaimEventRepository eventRepository;
    private final TransactionTemplate transactionTemplate;
    private final long dispatchDelayMs;

    public RepairerDispatchWorker(
            RepairerMessageRepository messageRepository,
            ClaimEventRepository eventRepository,
            TransactionTemplate transactionTemplate,
            @Value("${claims.async.dispatch-delay-ms:1200}") long dispatchDelayMs
    ) {
        this.messageRepository = messageRepository;
        this.eventRepository = eventRepository;
        this.transactionTemplate = transactionTemplate;
        this.dispatchDelayMs = dispatchDelayMs;
    }

    @Async("claimsAsyncExecutor")
    public void dispatchOutboundAsync(Long messageId, boolean isRetry) {
        sleepQuietly(dispatchDelayMs / 2);

        Boolean shouldContinue = transactionTemplate.execute(status -> {
            return messageRepository.findById(messageId).map(msg -> {
                if (msg.getDispatchStatus() != DispatchStatus.QUEUED) {
                    return false;
                }
                msg.setDispatchStatus(DispatchStatus.DISPATCHED);
                msg.setAttemptCount(msg.getAttemptCount() + 1);
                msg.setLastError(null);
                messageRepository.save(msg);
                return true;
            }).orElse(false);
        });

        if (!Boolean.TRUE.equals(shouldContinue)) {
            return;
        }

        sleepQuietly(dispatchDelayMs / 2);

        transactionTemplate.executeWithoutResult(status -> {
            messageRepository.findById(messageId).ifPresent(msg -> {
                boolean simulateFailure = !isRetry && msg.getSubject().contains("[SIMULATE_FAIL]");
                Instant now = Instant.now();
                if (simulateFailure) {
                    msg.setDispatchStatus(DispatchStatus.FAILED);
                    msg.setLastError("Simulated partner repairer gateway timeout (HTTP 504)");
                    messageRepository.save(msg);
                    eventRepository.save(new ClaimEvent(
                            msg.getClaimId(),
                            ClaimEventType.DISPATCH_FAILED,
                            "Repairer Outbox Worker",
                            "Failed to deliver message '" + msg.getSubject() + "': HTTP 504 gateway timeout.",
                            null,
                            now
                    ));
                } else {
                    msg.setDispatchStatus(DispatchStatus.DELIVERED);
                    msg.setDispatchedAt(now);
                    msg.setLastError(null);
                    messageRepository.save(msg);
                }
            });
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
