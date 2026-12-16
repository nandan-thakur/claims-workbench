package com.protectyou.claims.claim;

import com.protectyou.claims.api.dto.WorkbenchSummaryDto;
import com.protectyou.claims.market.Market;
import com.protectyou.claims.market.MarketCode;
import com.protectyou.claims.market.MarketRepository;
import com.protectyou.claims.repairer.RepairerMessageRepository;
import com.protectyou.claims.security.CurrentUser;
import com.protectyou.claims.security.CurrentUserService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WorkbenchSummaryService {

    private static final Set<ClaimStatus> TERMINAL_STATUSES = EnumSet.of(
            ClaimStatus.SETTLED,
            ClaimStatus.CLOSED,
            ClaimStatus.REJECTED
    );

    private final ClaimRepository claimRepository;
    private final MarketRepository marketRepository;
    private final RepairerMessageRepository messageRepository;
    private final LiabilityExposureCalculator exposureCalculator;
    private final CurrentUserService currentUserService;

    public WorkbenchSummaryService(
            ClaimRepository claimRepository,
            MarketRepository marketRepository,
            RepairerMessageRepository messageRepository,
            LiabilityExposureCalculator exposureCalculator,
            CurrentUserService currentUserService
    ) {
        this.claimRepository = claimRepository;
        this.marketRepository = marketRepository;
        this.messageRepository = messageRepository;
        this.exposureCalculator = exposureCalculator;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public WorkbenchSummaryDto summarize(String adjuster, MarketCode marketCode) {
        CurrentUser currentUser = currentUserService.requireCurrentUser();
        String effectiveAdjuster = currentUser.isAdmin() ? adjuster : currentUser.fullName();
        return summarizeForAdjuster(effectiveAdjuster, marketCode);
    }

    @Transactional(readOnly = true)
    public WorkbenchSummaryDto summarizeForAdjuster(String adjuster, MarketCode marketCode) {
        Instant now = Instant.now();
        Instant riskCutoff = now.plus(24, ChronoUnit.HOURS);

        Map<MarketCode, Market> markets = marketRepository.findAll().stream()
                .collect(Collectors.toMap(Market::getCode, Function.identity()));

        boolean filterByAdjuster = adjuster != null && !adjuster.isBlank() && !"ALL".equalsIgnoreCase(adjuster.trim());

        List<Claim> matchingOpenClaims = claimRepository.findAllByOrderBySlaDueAtAsc().stream()
                .filter(c -> !TERMINAL_STATUSES.contains(c.getStatus()))
                .filter(c -> marketCode == null || c.getMarketCode() == marketCode)
                .filter(c -> !filterByAdjuster || c.getAssignedAdjuster().equalsIgnoreCase(adjuster.trim()))
                .toList();

        long slaBreached = matchingOpenClaims.stream()
                .filter(c -> c.getSlaDueAt().isBefore(now))
                .count();

        long slaAtRisk = matchingOpenClaims.stream()
                .filter(c -> !c.getSlaDueAt().isBefore(now) && !c.getSlaDueAt().isAfter(riskCutoff))
                .count();

        BigDecimal totalExposureUsd = matchingOpenClaims.stream()
                .map(c -> {
                    Market m = markets.get(c.getMarketCode());
                    BigDecimal fx = m != null ? m.getFxRateToUsd() : BigDecimal.ONE;
                    return exposureCalculator.calculate(
                            c.getGrossReserve(),
                            c.getPaidToDate(),
                            c.getDeductibleApplied(),
                            c.getPolicy().getCoverageLimit(),
                            fx
                    ).netExposureUsd();
                })
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        long pendingRepairerCount;
        if (filterByAdjuster && marketCode != null) {
            pendingRepairerCount = messageRepository.countClaimsWithPendingOrFailedMessagesForAdjusterAndMarket(
                    adjuster.trim(), marketCode);
        } else if (filterByAdjuster) {
            pendingRepairerCount = messageRepository.countClaimsWithPendingOrFailedMessagesForAdjuster(adjuster.trim());
        } else if (marketCode != null) {
            pendingRepairerCount = messageRepository.countClaimsWithPendingOrFailedMessagesForMarket(marketCode);
        } else {
            pendingRepairerCount = messageRepository.countClaimsWithPendingOrFailedMessages();
        }

        return new WorkbenchSummaryDto(
                matchingOpenClaims.size(),
                slaAtRisk,
                slaBreached,
                totalExposureUsd,
                pendingRepairerCount
        );
    }
}
