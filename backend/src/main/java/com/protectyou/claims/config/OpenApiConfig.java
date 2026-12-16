package com.protectyou.claims.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI claimsWorkbenchOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("ProtectYou Insurance — Claims Workbench API")
                        .version("1.0.0")
                        .description("Unified adjuster workbench API for motor and property claims across six markets."));
    }
}
