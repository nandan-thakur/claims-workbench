package com.protectyou.claims.repairer;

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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
public class RepairerMessageService {

    private final ClaimRepository claimRepository;
    private final RepairerMessageRepository messageRepository;
    private final ClaimEventRepository eventRepository;
    private final RepairerDispatchWorker dispatchWorker;
    private final CurrentUserService currentUserService;

    public RepairerMessageService(
            ClaimRepository claimRepository,
            RepairerMessageRepository messageRepository,
            ClaimEventRepository eventRepository,
            RepairerDispatchWorker dispatchWorker,
            CurrentUserService currentUserService
    ) {
        this.claimRepository = claimRepository;
        this.messageRepository = messageRepository;
        this.eventRepository = eventRepository;
        this.dispatchWorker = dispatchWorker;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public RepairerMessage queueOutbound(Long claimId, String senderName, String subject, String body) {
        Claim claim = claimRepository.findWithDetailsById(claimId)
                .orElseThrow(() -> new NotFoundException("Claim not found: " + claimId));
        CurrentUser user = currentUserService.ensureClaimAccess(claim);
        Repairer repairer = claim.getAssignedRepairer();
        if (repairer == null) {
            throw new BusinessRuleException("Assign a partner repairer before sending repairer messages.");
        }

        Instant now = Instant.now();
        RepairerMessage msg = messageRepository.save(new RepairerMessage(
                claimId,
                repairer.getId(),
                MessageDirection.OUTBOUND,
                user.fullName(),
                subject.trim(),
                body.trim(),
                DispatchStatus.QUEUED,
                0,
                now,
                null
        ));
        claim.touch(now);
        eventRepository.save(new ClaimEvent(
                claimId,
                ClaimEventType.REPAIRER_MESSAGE_SENT,
                user.fullName(),
                "Queued outbound message to " + repairer.getName() + ": '" + subject.trim() + "'.",
                null,
                now
        ));

        scheduleAfterCommit(msg.getId(), false);
        return msg;
    }

    @Transactional
    public RepairerMessage retry(Long claimId, Long messageId) {
        Claim claim = claimRepository.findById(claimId)
                .orElseThrow(() -> new NotFoundException("Claim not found: " + claimId));
        currentUserService.ensureClaimAccess(claim);
        RepairerMessage msg = messageRepository.findByIdAndClaimId(messageId, claimId)
                .orElseThrow(() -> new NotFoundException("Repairer message not found: " + messageId));
        if (msg.getDirection() != MessageDirection.OUTBOUND || msg.getDispatchStatus() != DispatchStatus.FAILED) {
            throw new BusinessRuleException("Only FAILED outbound repairer messages can be retried.");
        }
        msg.setDispatchStatus(DispatchStatus.QUEUED);
        msg.setLastError(null);
        RepairerMessage saved = messageRepository.save(msg);

        scheduleAfterCommit(saved.getId(), true);
        return saved;
    }

    @Transactional
    public RepairerMessage simulateInbound(Long claimId, String subject, String body) {
        Claim claim = claimRepository.findWithDetailsById(claimId)
                .orElseThrow(() -> new NotFoundException("Claim not found: " + claimId));
        currentUserService.ensureClaimAccess(claim);
        Repairer repairer = claim.getAssignedRepairer();
        if (repairer == null) {
            throw new BusinessRuleException("Assign a partner repairer before simulating an inbound reply.");
        }

        Instant now = Instant.now();
        RepairerMessage msg = messageRepository.save(new RepairerMessage(
                claimId,
                repairer.getId(),
                MessageDirection.INBOUND,
                repairer.getName(),
                subject.trim(),
                body.trim(),
                DispatchStatus.DELIVERED,
                1,
                now,
                now
        ));
        claim.touch(now);
        eventRepository.save(new ClaimEvent(
                claimId,
                ClaimEventType.REPAIRER_MESSAGE_RECEIVED,
                repairer.getName(),
                "Received partner repairer update: '" + subject.trim() + "'.",
                null,
                now
        ));
        return msg;
    }

    private void scheduleAfterCommit(Long messageId, boolean isRetry) {
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    dispatchWorker.dispatchOutboundAsync(messageId, isRetry);
                }
            });
        } else {
            dispatchWorker.dispatchOutboundAsync(messageId, isRetry);
        }
    }
}
