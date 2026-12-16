package com.protectyou.claims.api;

import com.protectyou.claims.api.dto.ReferenceDataDto;
import com.protectyou.claims.claim.ClaimRepository;
import com.protectyou.claims.market.MarketRepository;
import com.protectyou.claims.policy.PolicyRepository;
import com.protectyou.claims.repairer.RepairerRepository;
import java.util.Comparator;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/reference-data")
public class ReferenceDataController {

    private final MarketRepository marketRepository;
    private final RepairerRepository repairerRepository;
    private final PolicyRepository policyRepository;
    private final ClaimRepository claimRepository;
    private final ClaimMapper mapper;

    public ReferenceDataController(
            MarketRepository marketRepository,
            RepairerRepository repairerRepository,
            PolicyRepository policyRepository,
            ClaimRepository claimRepository,
            ClaimMapper mapper
    ) {
        this.marketRepository = marketRepository;
        this.repairerRepository = repairerRepository;
        this.policyRepository = policyRepository;
        this.claimRepository = claimRepository;
        this.mapper = mapper;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ReferenceDataDto getReferenceData() {
        var markets = marketRepository.findAll().stream()
                .sorted(Comparator.comparing(m -> m.getCode().name()))
                .map(mapper::toMarketDto)
                .toList();
        var repairers = repairerRepository.findAllByOrderByMarketCodeAscNameAsc().stream()
                .map(mapper::toRepairerDto)
                .toList();
        var policies = policyRepository.findAllByOrderByMarketCodeAscPolicyNumberAsc().stream()
                .map(mapper::toPolicyDto)
                .toList();
        var adjusters = claimRepository.findDistinctAdjusters();
        return new ReferenceDataDto(markets, repairers, policies, adjusters);
    }
}
