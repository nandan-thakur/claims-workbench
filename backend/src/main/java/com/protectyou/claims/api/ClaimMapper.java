package com.protectyou.claims.api;

import com.protectyou.claims.api.dto.ClaimDetailDto;
import com.protectyou.claims.api.dto.ClaimDocumentDto;
import com.protectyou.claims.api.dto.ClaimQueuePageDto;
import com.protectyou.claims.api.dto.ReferenceDataDto;
import com.protectyou.claims.api.dto.RepairerMessageDto;
import com.protectyou.claims.claim.Claim;
import com.protectyou.claims.claim.ClaimEvent;
import com.protectyou.claims.claim.ClaimStateMachine;
import com.protectyou.claims.claim.ClaimStatus;
import com.protectyou.claims.claim.LiabilityExposureCalculator;
import com.protectyou.claims.claim.LiabilityExposureCalculator.ExposureSnapshot;
import com.protectyou.claims.claimant.Claimant;
import com.protectyou.claims.document.ClaimDocument;
import com.protectyou.claims.market.Market;
import com.protectyou.claims.policy.Policy;
import com.protectyou.claims.repairer.Repairer;
import com.protectyou.claims.repairer.RepairerMessage;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Component;

@Component
public class ClaimMapper {

    private static final Set<ClaimStatus> TERMINAL_STATUSES = EnumSet.of(
            ClaimStatus.SETTLED,
            ClaimStatus.CLOSED,
            ClaimStatus.REJECTED
    );

    private final ClaimStateMachine stateMachine;
    private final LiabilityExposureCalculator exposureCalculator;

    public ClaimMapper(ClaimStateMachine stateMachine, LiabilityExposureCalculator exposureCalculator) {
        this.stateMachine = stateMachine;
        this.exposureCalculator = exposureCalculator;
    }

    public ClaimQueuePageDto.ClaimQueueItemDto toQueueItem(Claim claim, Market market, Instant now) {
        BigDecimal fx = market != null ? market.getFxRateToUsd() : BigDecimal.ONE;
        ExposureSnapshot exposure = exposureCalculator.calculate(
                claim.getGrossReserve(),
                claim.getPaidToDate(),
                claim.getDeductibleApplied(),
                claim.getPolicy().getCoverageLimit(),
                fx
        );
        return new ClaimQueuePageDto.ClaimQueueItemDto(
                claim.getId(),
                claim.getClaimNumber(),
                claim.getMarketCode(),
                claim.getLineOfBusiness(),
                claim.getStatus(),
                claim.getPriority(),
                claim.getClaimant().getFullName(),
                claim.getPolicy().getPolicyNumber(),
                claim.getAssignedAdjuster(),
                claim.getCurrency(),
                exposure.netOutstandingExposure(),
                exposure.overLimitWarning(),
                claim.getSlaDueAt(),
                isSlaBreached(claim, now),
                claim.getUpdatedAt(),
                claim.getVersion()
        );
    }

    public ClaimDetailDto toDetail(
            Claim claim,
            Market market,
            List<ClaimEvent> events,
            List<ClaimDocument> documents,
            List<RepairerMessage> messages,
            Instant now
    ) {
        BigDecimal fx = market != null ? market.getFxRateToUsd() : BigDecimal.ONE;
        ExposureSnapshot exposure = exposureCalculator.calculate(
                claim.getGrossReserve(),
                claim.getPaidToDate(),
                claim.getDeductibleApplied(),
                claim.getPolicy().getCoverageLimit(),
                fx
        );
        Claimant claimant = claim.getClaimant();
        return new ClaimDetailDto(
                claim.getId(),
                claim.getClaimNumber(),
                claim.getMarketCode(),
                claim.getLineOfBusiness(),
                claim.getStatus(),
                stateMachine.allowedNextStatuses(claim.getStatus()),
                claim.getPriority(),
                claim.getAssignedAdjuster(),
                claim.getIncidentDate(),
                claim.getReportedAt(),
                claim.getSlaDueAt(),
                isSlaBreached(claim, now),
                claim.getIncidentLocation(),
                claim.getIncidentSummary(),
                claim.getCurrency(),
                claim.getGrossReserve(),
                claim.getPaidToDate(),
                claim.getDeductibleApplied(),
                exposure.netOutstandingExposure(),
                exposure.coverageRemaining(),
                exposure.overLimitWarning(),
                exposure.netExposureUsd(),
                claim.getVersion(),
                toPolicyDto(claim.getPolicy()),
                new ClaimDetailDto.ClaimantDto(
                        claimant.getId(),
                        claimant.getFullName(),
                        claimant.getEmail(),
                        claimant.getPhone(),
                        claimant.getPreferredContact()
                ),
                claim.getAssignedRepairer() != null ? toRepairerDto(claim.getAssignedRepairer()) : null,
                events.stream().map(e -> new ClaimDetailDto.ClaimEventDto(
                        e.getId(),
                        e.getEventType().name(),
                        e.getActor(),
                        e.getSummary(),
                        e.getCreatedAt()
                )).toList(),
                documents.stream().map(this::toDocumentDto).toList(),
                messages.stream().map(this::toMessageDto).toList()
        );
    }

    public ReferenceDataDto.MarketDto toMarketDto(Market market) {
        return new ReferenceDataDto.MarketDto(
                market.getCode(),
                market.getName(),
                market.getCurrency(),
                market.getFxRateToUsd(),
                market.getSlaTargetHours()
        );
    }

    public ReferenceDataDto.RepairerDto toRepairerDto(Repairer repairer) {
        return new ReferenceDataDto.RepairerDto(
                repairer.getId(),
                repairer.getName(),
                repairer.getMarketCode(),
                repairer.getSpecialty(),
                repairer.getEmail(),
                repairer.getPhone(),
                repairer.getSlaResponseHours()
        );
    }

    public ReferenceDataDto.PolicySummaryDto toPolicyDto(Policy policy) {
        return new ReferenceDataDto.PolicySummaryDto(
                policy.getId(),
                policy.getPolicyNumber(),
                policy.getMarketCode(),
                policy.getLineOfBusiness(),
                policy.getHolderName(),
                policy.getCoverageLimit(),
                policy.getDeductible(),
                policy.getStatus()
        );
    }

    public ClaimDocumentDto toDocumentDto(ClaimDocument doc) {
        return new ClaimDocumentDto(
                doc.getId(),
                doc.getFileName(),
                doc.getContentType(),
                doc.getFileSizeBytes(),
                doc.getCategory(),
                doc.getScanStatus(),
                doc.getUploadedBy(),
                doc.getUploadedAt()
        );
    }

    public RepairerMessageDto toMessageDto(RepairerMessage msg) {
        return new RepairerMessageDto(
                msg.getId(),
                msg.getDirection().name(),
                msg.getSenderName(),
                msg.getSubject(),
                msg.getBody(),
                msg.getDispatchStatus(),
                msg.getAttemptCount(),
                msg.getLastError(),
                msg.getCreatedAt(),
                msg.getDispatchedAt()
        );
    }

    private boolean isSlaBreached(Claim claim, Instant now) {
        return !TERMINAL_STATUSES.contains(claim.getStatus()) && claim.getSlaDueAt().isBefore(now);
    }
}
