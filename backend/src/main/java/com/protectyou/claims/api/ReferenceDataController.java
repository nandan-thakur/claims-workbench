package com.protectyou.claims.api;

import com.protectyou.claims.api.dto.ReferenceDataDto;
import com.protectyou.claims.market.MarketRepository;
import com.protectyou.claims.policy.PolicyRepository;
import com.protectyou.claims.repairer.RepairerRepository;
import com.protectyou.claims.security.AppUser;
import com.protectyou.claims.security.AppUserRepository;
import com.protectyou.claims.security.CurrentUser;
import com.protectyou.claims.security.CurrentUserService;
import com.protectyou.claims.security.UserRole;
import java.util.Comparator;
import java.util.List;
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
    private final AppUserRepository userRepository;
    private final CurrentUserService currentUserService;
    private final ClaimMapper mapper;

    public ReferenceDataController(
            MarketRepository marketRepository,
            RepairerRepository repairerRepository,
            PolicyRepository policyRepository,
            AppUserRepository userRepository,
            CurrentUserService currentUserService,
            ClaimMapper mapper
    ) {
        this.marketRepository = marketRepository;
        this.repairerRepository = repairerRepository;
        this.policyRepository = policyRepository;
        this.userRepository = userRepository;
        this.currentUserService = currentUserService;
        this.mapper = mapper;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ReferenceDataDto getReferenceData() {
        CurrentUser currentUser = currentUserService.requireCurrentUser();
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
        List<String> adjusters = currentUser.isAdmin()
                ? userRepository.findByRoleOrderByFullNameAsc(UserRole.ADJUSTER).stream()
                        .map(AppUser::getFullName)
                        .toList()
                : List.of(currentUser.fullName());
        return new ReferenceDataDto(markets, repairers, policies, adjusters);
    }
}
