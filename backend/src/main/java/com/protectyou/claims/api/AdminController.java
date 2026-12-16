package com.protectyou.claims.api;

import com.protectyou.claims.api.dto.SecurityDtos.AdjusterSummaryDto;
import com.protectyou.claims.api.dto.SecurityDtos.AuthResponse;
import com.protectyou.claims.api.dto.SecurityDtos.CreateAdjusterRequest;
import com.protectyou.claims.api.dto.SecurityDtos.IssuedCredentialDto;
import com.protectyou.claims.api.dto.SecurityDtos.UserProfileDto;
import com.protectyou.claims.bootstrap.DemoSeedService;
import com.protectyou.claims.claim.WorkbenchSummaryService;
import com.protectyou.claims.common.BusinessRuleException;
import com.protectyou.claims.common.ConflictException;
import com.protectyou.claims.common.NotFoundException;
import com.protectyou.claims.security.AppUser;
import com.protectyou.claims.security.AppUserRepository;
import com.protectyou.claims.security.CurrentUser;
import com.protectyou.claims.security.CurrentUserService;
import com.protectyou.claims.security.JwtService;
import com.protectyou.claims.security.UserRole;
import jakarta.validation.Valid;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AppUserRepository userRepository;
    private final WorkbenchSummaryService summaryService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CurrentUserService currentUserService;
    private final DemoSeedService demoSeedService;

    public AdminController(
            AppUserRepository userRepository,
            WorkbenchSummaryService summaryService,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            CurrentUserService currentUserService,
            DemoSeedService demoSeedService
    ) {
        this.userRepository = userRepository;
        this.summaryService = summaryService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.currentUserService = currentUserService;
        this.demoSeedService = demoSeedService;
    }

    @GetMapping("/adjusters")
    @Transactional(readOnly = true)
    public List<AdjusterSummaryDto> listAdjusters() {
        return userRepository.findByRoleOrderByFullNameAsc(UserRole.ADJUSTER).stream()
                .map(user -> {
                    var summary = summaryService.summarizeForAdjuster(user.getFullName(), null);
                    return new AdjusterSummaryDto(
                            user.getId(),
                            user.getUsername(),
                            user.getEmail(),
                            user.getFullName(),
                            user.getAssignedMarketList(),
                            user.isActive(),
                            user.getCreatedAt(),
                            summary.openClaimsCount(),
                            summary.slaBreachedCount(),
                            summary.totalNetExposureUsd()
                    );
                })
                .toList();
    }

    @PostMapping("/adjusters")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public IssuedCredentialDto createAdjuster(@Valid @RequestBody CreateAdjusterRequest request) {
        if (userRepository.existsByUsernameIgnoreCase(request.username().trim())) {
            throw new ConflictException("Username already exists: " + request.username(), null, null);
        }
        if (userRepository.existsByEmailIgnoreCase(request.email().trim())) {
            throw new ConflictException("Email already exists: " + request.email(), null, null);
        }

        String tempPassword = demoSeedService.generatePassword("Adj");
        AppUser saved = userRepository.save(new AppUser(
                request.username().trim().toLowerCase(),
                request.email().trim().toLowerCase(),
                request.fullName().trim(),
                UserRole.ADJUSTER,
                passwordEncoder.encode(tempPassword),
                request.assignedMarkets(),
                Instant.now()
        ));

        return new IssuedCredentialDto(
                saved.getId(),
                saved.getUsername(),
                saved.getEmail(),
                saved.getFullName(),
                saved.getRole(),
                tempPassword
        );
    }

    @PostMapping("/adjusters/{userId}/reset-password")
    @Transactional
    public IssuedCredentialDto resetAdjusterPassword(@PathVariable Long userId) {
        AppUser user = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("Adjuster not found: " + userId));
        if (user.getRole() != UserRole.ADJUSTER) {
            throw new BusinessRuleException("Password reset endpoint only targets ADJUSTER accounts.");
        }

        String tempPassword = demoSeedService.generatePassword("Adj");
        user.setPasswordHash(passwordEncoder.encode(tempPassword));
        userRepository.save(user);

        return new IssuedCredentialDto(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getFullName(),
                user.getRole(),
                tempPassword
        );
    }

    @PostMapping("/impersonate/{userId}")
    @Transactional(readOnly = true)
    public AuthResponse impersonateAdjuster(@PathVariable Long userId) {
        CurrentUser admin = currentUserService.requireCurrentUser();
        AppUser target = userRepository.findById(userId)
                .orElseThrow(() -> new NotFoundException("Adjuster not found: " + userId));
        if (target.getRole() != UserRole.ADJUSTER || !target.isActive()) {
            throw new BusinessRuleException("Can only log in as an active ADJUSTER account.");
        }

        String token = jwtService.issueToken(target, admin.username());
        return new AuthResponse(
                token,
                jwtService.getTtlSeconds(),
                new UserProfileDto(
                        target.getId(),
                        target.getUsername(),
                        target.getEmail(),
                        target.getFullName(),
                        target.getRole(),
                        target.getAssignedMarketList(),
                        admin.username()
                )
        );
    }
}
