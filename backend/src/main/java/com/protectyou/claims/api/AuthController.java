package com.protectyou.claims.api;

import com.protectyou.claims.api.dto.SecurityDtos.AuthResponse;
import com.protectyou.claims.api.dto.SecurityDtos.ChangePasswordRequest;
import com.protectyou.claims.api.dto.SecurityDtos.LoginRequest;
import com.protectyou.claims.api.dto.SecurityDtos.UserProfileDto;
import com.protectyou.claims.common.BusinessRuleException;
import com.protectyou.claims.common.NotFoundException;
import com.protectyou.claims.security.AppUser;
import com.protectyou.claims.security.AppUserRepository;
import com.protectyou.claims.security.CurrentUser;
import com.protectyou.claims.security.CurrentUserService;
import com.protectyou.claims.security.JwtService;
import jakarta.validation.Valid;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AppUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CurrentUserService currentUserService;

    public AuthController(
            AppUserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            CurrentUserService currentUserService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.currentUserService = currentUserService;
    }

    @PostMapping("/login")
    @Transactional(readOnly = true)
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        AppUser user = userRepository.findByUsernameOrEmailIgnoreCase(request.usernameOrEmail().trim())
                .orElseThrow(() -> new BadCredentialsException("Invalid username or password."));

        if (!user.isActive() || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid username or password.");
        }

        String token = jwtService.issueToken(user, null);
        return new AuthResponse(
                token,
                jwtService.getTtlSeconds(),
                new UserProfileDto(
                        user.getId(),
                        user.getUsername(),
                        user.getEmail(),
                        user.getFullName(),
                        user.getRole(),
                        user.getAssignedMarketList(),
                        null
                )
        );
    }

    @GetMapping("/me")
    public UserProfileDto me() {
        CurrentUser current = currentUserService.requireCurrentUser();
        return new UserProfileDto(
                current.userId(),
                current.username(),
                current.email(),
                current.fullName(),
                current.role(),
                current.assignedMarkets(),
                current.impersonatedBy()
        );
    }

    @PostMapping("/change-password")
    @Transactional
    public void changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        CurrentUser current = currentUserService.requireCurrentUser();
        AppUser user = userRepository.findById(current.userId())
                .orElseThrow(() -> new NotFoundException("User not found."));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new BusinessRuleException("Current password is incorrect.");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
    }
}
