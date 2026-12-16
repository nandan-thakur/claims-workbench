package com.protectyou.claims.claim;

import com.protectyou.claims.api.ClaimMapper;
import com.protectyou.claims.api.dto.ClaimActionRequests.AssignRepairerRequest;
import com.protectyou.claims.api.dto.ClaimActionRequests.UpdateClaimStatusRequest;
import com.protectyou.claims.api.dto.ClaimActionRequests.UpdateExposureRequest;
import com.protectyou.claims.api.dto.ClaimDetailDto;
import com.protectyou.claims.api.dto.ClaimQueuePageDto;
import com.protectyou.claims.api.dto.CreateClaimRequest;
import com.protectyou.claims.api.dto.SecurityDtos.ReassignAdjusterRequest;
import com.protectyou.claims.claimant.Claimant;
import com.protectyou.claims.claimant.ClaimantRepository;
import com.protectyou.claims.common.BusinessRuleException;
import com.protectyou.claims.common.ConflictException;
import com.protectyou.claims.common.NotFoundException;
import com.protectyou.claims.document.ClaimDocumentRepository;
import com.protectyou.claims.market.Market;
import com.protectyou.claims.market.MarketCode;
import com.protectyou.claims.market.MarketRepository;
import com.protectyou.claims.policy.LineOfBusiness;
import com.protectyou.claims.policy.Policy;
import com.protectyou.claims.policy.PolicyRepository;
import com.protectyou.claims.repairer.Repairer;
import com.protectyou.claims.repairer.RepairerMessageRepository;
import com.protectyou.claims.repairer.RepairerRepository;
import com.protectyou.claims.security.CurrentUser;
import com.protectyou.claims.security.CurrentUserService;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ClaimService {

    private final ClaimRepository claimRepository;
    private final ClaimEventRepository eventRepository;
    private final ClaimDocumentRepository documentRepository;
    private final RepairerMessageRepository messageRepository;
    private final MarketRepository marketRepository;
    private final PolicyRepository policyRepository;
    private final ClaimantRepository claimantRepository;
    private final RepairerRepository repairerRepository;
    private final ClaimStateMachine stateMachine;
    private final ClaimMapper mapper;
    private final CurrentUserService currentUserService;

    public ClaimService(
            ClaimRepository claimRepository,
            ClaimEventRepository eventRepository,
            ClaimDocumentRepository documentRepository,
            RepairerMessageRepository messageRepository,
            MarketRepository marketRepository,
            PolicyRepository policyRepository,
            ClaimantRepository claimantRepository,
            RepairerRepository repairerRepository,
            ClaimStateMachine stateMachine,
            ClaimMapper mapper,
            CurrentUserService currentUserService
    ) {
        this.claimRepository = claimRepository;
        this.eventRepository = eventRepository;
        this.documentRepository = documentRepository;
        this.messageRepository = messageRepository;
        this.marketRepository = marketRepository;
        this.policyRepository = policyRepository;
        this.claimantRepository = claimantRepository;
        this.repairerRepository = repairerRepository;
        this.stateMachine = stateMachine;
        this.mapper = mapper;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public ClaimQueuePageDto listQueue(
            MarketCode marketCode,
            LineOfBusiness lineOfBusiness,
            ClaimStatus status,
            String adjuster,
            boolean slaAtRiskOnly,
            String search,
            int page,
            int size
    ) {
        CurrentUser currentUser = currentUserService.requireCurrentUser();
        String effectiveAdjuster = currentUser.isAdmin() ? adjuster : currentUser.fullName();

        Instant now = Instant.now();
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        PageRequest pageable = PageRequest.of(safePage, safeSize);

        Page<Claim> result = claimRepository.findAll(
                ClaimSpecifications.filter(marketCode, lineOfBusiness, status, effectiveAdjuster, slaAtRiskOnly, search, now),
                pageable
        );

        Map<MarketCode, Market> markets = marketRepository.findAll().stream()
                .collect(Collectors.toMap(Market::getCode, Function.identity()));

        var items = result.getContent().stream()
                .map(c -> mapper.toQueueItem(c, markets.get(c.getMarketCode()), now))
                .toList();

        return new ClaimQueuePageDto(items, result.getTotalElements(), safePage, safeSize, result.getTotalPages());
    }

    @Transactional(readOnly = true)
    public ClaimDetailDto getDetail(Long claimId) {
        Claim claim = loadClaim(claimId);
        currentUserService.ensureClaimAccess(claim);
        return hydrateDetail(claim);
    }

    @Transactional
    public ClaimDetailDto createClaim(CreateClaimRequest req) {
        CurrentUser currentUser = currentUserService.requireCurrentUser();
        String effectiveAdjuster = currentUser.isAdmin() ? req.assignedAdjuster().trim() : currentUser.fullName();

        Policy policy = policyRepository.findById(req.policyId())
                .orElseThrow(() -> new NotFoundException("Policy not found: " + req.policyId()));
        Market market = marketRepository.findById(policy.getMarketCode())
                .orElseThrow(() -> new NotFoundException("Market not found: " + policy.getMarketCode()));

        Claimant claimant = claimantRepository.save(new Claimant(
                req.claimantName().trim(),
                req.claimantEmail().trim(),
                req.claimantPhone() != null ? req.claimantPhone().trim() : null,
                "EMAIL"
        ));

        Instant now = Instant.now();
        Instant slaDueAt = now.plus(market.getSlaTargetHours(), ChronoUnit.HOURS);
        long sequence = claimRepository.count() + 701;
        String claimNumber = String.format("CLM-%s-%d-%04d", market.getCode().name(), req.incidentDate().getYear(), sequence);

        Claim claim = claimRepository.saveAndFlush(new Claim(
                claimNumber,
                policy,
                claimant,
                req.priority(),
                effectiveAdjuster,
                req.incidentDate(),
                now,
                slaDueAt,
                req.incidentLocation().trim(),
                req.incidentSummary().trim(),
                market.getCurrency(),
                req.initialReserve(),
                policy.getDeductible()
        ));

        eventRepository.save(new ClaimEvent(
                claim.getId(),
                ClaimEventType.CLAIM_CREATED,
                currentUser.fullName(),
                "FNOL registered for policy " + policy.getPolicyNumber() + " (" + market.getCurrency() + " " + req.initialReserve() + " initial reserve).",
                null,
                now
        ));

        return hydrateDetail(claim);
    }

    @Transactional
    public ClaimDetailDto transitionStatus(Long claimId, UpdateClaimStatusRequest req) {
        Claim claim = loadClaim(claimId);
        CurrentUser user = currentUserService.ensureClaimAccess(claim);
        verifyVersion(claim, req.version());

        ClaimStatus previous = claim.getStatus();
        stateMachine.validateTransition(previous, req.targetStatus(), req.reason());

        Instant now = Instant.now();
        claim.setStatus(req.targetStatus());
        claim.touch(now);
        Claim saved = claimRepository.saveAndFlush(claim);

        String reasonSuffix = (req.reason() != null && !req.reason().isBlank())
                ? " Reason: " + req.reason().trim()
                : "";
        eventRepository.save(new ClaimEvent(
                saved.getId(),
                ClaimEventType.STATUS_CHANGED,
                user.fullName(),
                "Transitioned " + previous + " -> " + req.targetStatus() + "." + reasonSuffix,
                null,
                now
        ));

        return hydrateDetail(saved);
    }

    @Transactional
    public ClaimDetailDto updateExposure(Long claimId, UpdateExposureRequest req) {
        Claim claim = loadClaim(claimId);
        CurrentUser user = currentUserService.ensureClaimAccess(claim);
        verifyVersion(claim, req.version());

        if (req.paidToDate().compareTo(req.grossReserve()) > 0) {
            throw new BusinessRuleException("Paid to date cannot exceed gross reserve.");
        }

        Instant now = Instant.now();
        claim.setGrossReserve(req.grossReserve());
        claim.setPaidToDate(req.paidToDate());
        claim.setDeductibleApplied(req.deductibleApplied());
        claim.touch(now);
        Claim saved = claimRepository.saveAndFlush(claim);

        BigDecimal limit = saved.getPolicy().getCoverageLimit();
        String overLimitNote = req.grossReserve().compareTo(limit) > 0
                ? " [OVER POLICY LIMIT: " + saved.getCurrency() + " " + limit + "]"
                : "";
        String reasonNote = (req.reason() != null && !req.reason().isBlank())
                ? " Note: " + req.reason().trim()
                : "";

        eventRepository.save(new ClaimEvent(
                saved.getId(),
                ClaimEventType.RESERVE_UPDATED,
                user.fullName(),
                "Updated exposure — Gross: " + saved.getCurrency() + " " + req.grossReserve()
                        + ", Paid: " + req.paidToDate()
                        + ", Deductible: " + req.deductibleApplied()
                        + "." + overLimitNote + reasonNote,
                null,
                now
        ));

        return hydrateDetail(saved);
    }

    @Transactional
    public ClaimDetailDto assignRepairer(Long claimId, AssignRepairerRequest req) {
        Claim claim = loadClaim(claimId);
        CurrentUser user = currentUserService.ensureClaimAccess(claim);
        verifyVersion(claim, req.version());

        Repairer repairer = repairerRepository.findById(req.repairerId())
                .orElseThrow(() -> new NotFoundException("Repairer not found: " + req.repairerId()));
        if (repairer.getMarketCode() != claim.getMarketCode()) {
            throw new BusinessRuleException(
                    "Repairer " + repairer.getName() + " operates in " + repairer.getMarketCode()
                            + " and cannot be assigned to a " + claim.getMarketCode() + " claim.");
        }

        Instant now = Instant.now();
        claim.setAssignedRepairer(repairer);
        claim.touch(now);
        Claim saved = claimRepository.saveAndFlush(claim);

        eventRepository.save(new ClaimEvent(
                saved.getId(),
                ClaimEventType.REPAIRER_ASSIGNED,
                user.fullName(),
                "Assigned partner repairer " + repairer.getName() + " (" + repairer.getSpecialty() + ").",
                null,
                now
        ));

        return hydrateDetail(saved);
    }

    @Transactional
    public ClaimDetailDto reassignAdjuster(Long claimId, ReassignAdjusterRequest req) {
        Claim claim = loadClaim(claimId);
        CurrentUser admin = currentUserService.requireCurrentUser();
        verifyVersion(claim, req.version());

        String previous = claim.getAssignedAdjuster();
        String next = req.assignedAdjuster().trim();
        Instant now = Instant.now();
        claim.setAssignedAdjuster(next);
        claim.touch(now);
        Claim saved = claimRepository.saveAndFlush(claim);

        eventRepository.save(new ClaimEvent(
                saved.getId(),
                ClaimEventType.STATUS_CHANGED,
                admin.fullName(),
                "Reassigned claim adjuster from " + previous + " to " + next + ".",
                null,
                now
        ));

        return hydrateDetail(saved);
    }

    private Claim loadClaim(Long claimId) {
        return claimRepository.findWithDetailsById(claimId)
                .orElseThrow(() -> new NotFoundException("Claim not found: " + claimId));
    }

    private void verifyVersion(Claim claim, Long expectedVersion) {
        if (!Objects.equals(claim.getVersion(), expectedVersion)) {
            throw new ConflictException(
                    "Claim " + claim.getClaimNumber() + " was updated by another session (server version "
                            + claim.getVersion() + ", your version " + expectedVersion + "). Refresh to continue.",
                    claim.getVersion(),
                    claim.getStatus()
            );
        }
    }

    private ClaimDetailDto hydrateDetail(Claim claim) {
        Instant now = Instant.now();
        Market market = marketRepository.findById(claim.getMarketCode()).orElse(null);
        var events = eventRepository.findByClaimIdOrderByCreatedAtDescIdDesc(claim.getId());
        var documents = documentRepository.findByClaimIdOrderByUploadedAtDescIdDesc(claim.getId());
        var messages = messageRepository.findByClaimIdOrderByCreatedAtAscIdAsc(claim.getId());
        return mapper.toDetail(claim, market, events, documents, messages, now);
    }
}
