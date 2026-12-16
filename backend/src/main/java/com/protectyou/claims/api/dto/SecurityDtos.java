package com.protectyou.claims.api.dto;

import com.protectyou.claims.security.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class SecurityDtos {

    private SecurityDtos() {
    }

    public record BootstrapStatusDto(
            boolean initialized,
            long userCount,
            long claimCount
    ) {
    }

    public record IssuedCredentialDto(
            Long userId,
            String username,
            String email,
            String fullName,
            UserRole role,
            String temporaryPassword
    ) {
    }

    public record SeedDemoResponse(
            boolean initialized,
            IssuedCredentialDto adminCredentials,
            int adjusterCount,
            long seededClaimCount
    ) {
    }

    public record LoginRequest(
            @NotBlank String usernameOrEmail,
            @NotBlank String password
    ) {
    }

    public record UserProfileDto(
            Long id,
            String username,
            String email,
            String fullName,
            UserRole role,
            List<String> assignedMarkets,
            String impersonatedBy
    ) {
    }

    public record AuthResponse(
            String accessToken,
            long expiresInSeconds,
            UserProfileDto user
    ) {
    }

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 8, max = 100) String newPassword
    ) {
    }

    public record AdjusterSummaryDto(
            Long id,
            String username,
            String email,
            String fullName,
            List<String> assignedMarkets,
            boolean active,
            Instant createdAt,
            long openClaimsCount,
            long slaBreachedCount,
            BigDecimal totalNetExposureUsd
    ) {
    }

    public record CreateAdjusterRequest(
            @NotBlank @Size(min = 3, max = 60) String username,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 2, max = 120) String fullName,
            String assignedMarkets
    ) {
    }

    public record ReassignAdjusterRequest(
            @NotBlank String assignedAdjuster,
            @jakarta.validation.constraints.NotNull Long version
    ) {
    }
}
