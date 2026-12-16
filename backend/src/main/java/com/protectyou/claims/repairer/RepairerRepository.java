package com.protectyou.claims.repairer;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RepairerRepository extends JpaRepository<Repairer, Long> {
    List<Repairer> findAllByOrderByMarketCodeAscNameAsc();
}
