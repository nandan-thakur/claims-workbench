package com.protectyou.claims.security;

import com.protectyou.claims.claim.Claim;
import java.util.Arrays;
import java.util.List;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;

@Service
public class CurrentUserService {

    public CurrentUser ensureClaimAccess(Claim claim) {
        CurrentUser user = requireCurrentUser();
        if (!user.isAdmin() && !claim.getAssignedAdjuster().equalsIgnoreCase(user.fullName())) {
            throw new AccessDeniedException(
                    "Access denied: claim " + claim.getClaimNumber() + " is assigned to another adjuster.");
        }
        return user;
    }

    public CurrentUser requireCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || !(auth.getPrincipal() instanceof Jwt jwt)) {
            throw new AccessDeniedException("Authentication required.");
        }

        Long userId = jwt.getClaim("userId") instanceof Number num ? num.longValue() : null;
        String username = jwt.getSubject();
        String fullName = jwt.getClaimAsString("fullName");
        String email = jwt.getClaimAsString("email");
        String roleStr = jwt.getClaimAsString("role");
        String marketsCsv = jwt.getClaimAsString("assignedMarkets");
        String impersonatedBy = jwt.getClaimAsString("impersonatedBy");

        UserRole role = UserRole.valueOf(roleStr);
        List<String> markets = marketsCsv == null
                ? List.of()
                : Arrays.stream(marketsCsv.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();

        return new CurrentUser(userId, username, fullName, email, role, markets, impersonatedBy);
    }
}
