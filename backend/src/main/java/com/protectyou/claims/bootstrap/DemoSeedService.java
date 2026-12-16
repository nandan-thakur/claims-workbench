package com.protectyou.claims.bootstrap;

import com.protectyou.claims.api.dto.SecurityDtos.BootstrapStatusDto;
import com.protectyou.claims.api.dto.SecurityDtos.IssuedCredentialDto;
import com.protectyou.claims.api.dto.SecurityDtos.SeedDemoResponse;
import com.protectyou.claims.claim.ClaimRepository;
import com.protectyou.claims.common.ConflictException;
import com.protectyou.claims.security.AppUser;
import com.protectyou.claims.security.AppUserRepository;
import com.protectyou.claims.security.UserRole;
import java.security.SecureRandom;
import java.sql.Connection;
import java.time.Instant;
import javax.sql.DataSource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.DataSourceUtils;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DemoSeedService {

    private static final String PASSWORD_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    private final SecureRandom random = new SecureRandom();

    private final AppUserRepository userRepository;
    private final ClaimRepository claimRepository;
    private final PasswordEncoder passwordEncoder;
    private final DataSource dataSource;

    public DemoSeedService(
            AppUserRepository userRepository,
            ClaimRepository claimRepository,
            PasswordEncoder passwordEncoder,
            DataSource dataSource
    ) {
        this.userRepository = userRepository;
        this.claimRepository = claimRepository;
        this.passwordEncoder = passwordEncoder;
        this.dataSource = dataSource;
    }

    @Transactional(readOnly = true)
    public BootstrapStatusDto getStatus() {
        long users = userRepository.count();
        long claims = claimRepository.count();
        return new BootstrapStatusDto(users > 0, users, claims);
    }

    @Transactional
    public SeedDemoResponse seedDemoData() {
        if (userRepository.count() > 0 || claimRepository.count() > 0) {
            throw new ConflictException("Demo data has already been initialized.", null, null);
        }

        Connection conn = DataSourceUtils.getConnection(dataSource);
        try {
            ScriptUtils.executeSqlScript(conn, new ClassPathResource("db/seed/demo_seed.sql"));
        } finally {
            DataSourceUtils.releaseConnection(conn, dataSource);
        }

        Instant now = Instant.now();
        String adminPassword = generatePassword("Adm");
        String sarahPassword = generatePassword("Adj");
        String marcusPassword = generatePassword("Adj");

        AppUser admin = userRepository.save(new AppUser(
                "admin",
                "admin@protectyou.com",
                "ProtectYou Claims Admin",
                UserRole.ADMIN,
                passwordEncoder.encode(adminPassword),
                "UK,US,DE,SG,AU,JP",
                now
        ));

        userRepository.save(new AppUser(
                "sarah.chen",
                "sarah.chen@protectyou.com",
                "Sarah Chen",
                UserRole.ADJUSTER,
                passwordEncoder.encode(sarahPassword),
                "UK,US,DE,SG,AU,JP",
                now
        ));

        userRepository.save(new AppUser(
                "marcus.vance",
                "marcus.vance@protectyou.com",
                "Marcus Vance",
                UserRole.ADJUSTER,
                passwordEncoder.encode(marcusPassword),
                "UK,US,DE,SG,AU,JP",
                now
        ));

        long claimCount = claimRepository.count();
        return new SeedDemoResponse(
                true,
                new IssuedCredentialDto(
                        admin.getId(),
                        admin.getUsername(),
                        admin.getEmail(),
                        admin.getFullName(),
                        admin.getRole(),
                        adminPassword
                ),
                2,
                claimCount
        );
    }

    public String generatePassword(String prefix) {
        StringBuilder sb = new StringBuilder(prefix).append('-');
        for (int i = 0; i < 8; i++) {
            sb.append(PASSWORD_CHARS.charAt(random.nextInt(PASSWORD_CHARS.length())));
        }
        sb.append('!');
        return sb.toString();
    }
}
