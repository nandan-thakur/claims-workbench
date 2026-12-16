package com.protectyou.claims.security;

import java.util.List;

public record CurrentUser(
        Long userId,
        String username,
        String fullName,
        String email,
        UserRole role,
        List<String> assignedMarkets,
        String impersonatedBy
) {
    public boolean isAdmin() {
        return role == UserRole.ADMIN;
    }
}
