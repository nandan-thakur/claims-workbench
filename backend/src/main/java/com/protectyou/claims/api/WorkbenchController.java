package com.protectyou.claims.api;

import com.protectyou.claims.api.dto.WorkbenchSummaryDto;
import com.protectyou.claims.claim.WorkbenchSummaryService;
import com.protectyou.claims.market.MarketCode;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/workbench")
public class WorkbenchController {

    private final WorkbenchSummaryService summaryService;

    public WorkbenchController(WorkbenchSummaryService summaryService) {
        this.summaryService = summaryService;
    }

    @GetMapping("/summary")
    public WorkbenchSummaryDto getSummary(
            @RequestParam(required = false) String adjuster,
            @RequestParam(required = false) MarketCode marketCode
    ) {
        return summaryService.summarize(adjuster, marketCode);
    }
}
