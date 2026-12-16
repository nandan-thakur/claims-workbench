package com.protectyou.claims.api;

import com.protectyou.claims.api.dto.SecurityDtos.BootstrapStatusDto;
import com.protectyou.claims.api.dto.SecurityDtos.SeedDemoResponse;
import com.protectyou.claims.bootstrap.DemoSeedService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/bootstrap")
public class BootstrapController {

    private final DemoSeedService demoSeedService;

    public BootstrapController(DemoSeedService demoSeedService) {
        this.demoSeedService = demoSeedService;
    }

    @GetMapping("/status")
    public BootstrapStatusDto getStatus() {
        return demoSeedService.getStatus();
    }

    @PostMapping("/seed-demo")
    @ResponseStatus(HttpStatus.CREATED)
    public SeedDemoResponse seedDemo() {
        return demoSeedService.seedDemoData();
    }
}
