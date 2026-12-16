package com.protectyou.claims.api;

import com.protectyou.claims.api.dto.ClaimActionRequests.AssignRepairerRequest;
import com.protectyou.claims.api.dto.ClaimActionRequests.UpdateClaimStatusRequest;
import com.protectyou.claims.api.dto.ClaimActionRequests.UpdateExposureRequest;
import com.protectyou.claims.api.dto.ClaimDetailDto;
import com.protectyou.claims.api.dto.ClaimQueuePageDto;
import com.protectyou.claims.api.dto.CreateClaimRequest;
import com.protectyou.claims.api.dto.SecurityDtos.ReassignAdjusterRequest;
import com.protectyou.claims.claim.ClaimService;
import com.protectyou.claims.claim.ClaimStatus;
import com.protectyou.claims.market.MarketCode;
import com.protectyou.claims.policy.LineOfBusiness;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/claims")
public class ClaimController {

    private final ClaimService claimService;

    public ClaimController(ClaimService claimService) {
        this.claimService = claimService;
    }

    @GetMapping
    public ClaimQueuePageDto listClaims(
            @RequestParam(required = false) MarketCode marketCode,
            @RequestParam(required = false) LineOfBusiness lineOfBusiness,
            @RequestParam(required = false) ClaimStatus status,
            @RequestParam(required = false) String adjuster,
            @RequestParam(defaultValue = "false") boolean slaAtRiskOnly,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "25") int size
    ) {
        return claimService.listQueue(marketCode, lineOfBusiness, status, adjuster, slaAtRiskOnly, search, page, size);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ClaimDetailDto createClaim(@Valid @RequestBody CreateClaimRequest request) {
        return claimService.createClaim(request);
    }

    @GetMapping("/{claimId}")
    public ClaimDetailDto getClaim(@PathVariable Long claimId) {
        return claimService.getDetail(claimId);
    }

    @PatchMapping("/{claimId}/status")
    public ClaimDetailDto updateStatus(
            @PathVariable Long claimId,
            @Valid @RequestBody UpdateClaimStatusRequest request
    ) {
        return claimService.transitionStatus(claimId, request);
    }

    @PatchMapping("/{claimId}/exposure")
    public ClaimDetailDto updateExposure(
            @PathVariable Long claimId,
            @Valid @RequestBody UpdateExposureRequest request
    ) {
        return claimService.updateExposure(claimId, request);
    }

    @PatchMapping("/{claimId}/repairer")
    public ClaimDetailDto assignRepairer(
            @PathVariable Long claimId,
            @Valid @RequestBody AssignRepairerRequest request
    ) {
        return claimService.assignRepairer(claimId, request);
    }

    @PatchMapping("/{claimId}/adjuster")
    @PreAuthorize("hasRole('ADMIN')")
    public ClaimDetailDto reassignAdjuster(
            @PathVariable Long claimId,
            @Valid @RequestBody ReassignAdjusterRequest request
    ) {
        return claimService.reassignAdjuster(claimId, request);
    }
}
