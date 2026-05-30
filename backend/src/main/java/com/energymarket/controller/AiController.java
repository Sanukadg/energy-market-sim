package com.energymarket.controller;

import com.energymarket.dto.request.AiQueryRequest;
import com.energymarket.dto.response.AiInsightResponse;
import com.energymarket.exception.ResourceNotFoundException;
import com.energymarket.security.UserPrincipal;
import com.energymarket.service.AiAdvisorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/ai")
@RequiredArgsConstructor
public class AiController {

    private final AiAdvisorService aiAdvisorService;

    @PostMapping("/insights")
    public AiInsightResponse insights(@Valid @RequestBody AiQueryRequest request,
                                      @AuthenticationPrincipal UserPrincipal principal) {
        return aiAdvisorService.freeFormInsight(request.getMessage(), principal.userId());
    }

    @PostMapping("/bid-strategy/{plantId}")
    @PreAuthorize("hasRole('PLANT_OPERATOR')")
    public AiInsightResponse bidStrategy(@PathVariable UUID plantId,
                                         @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate bidDate,
                                         @AuthenticationPrincipal UserPrincipal principal) {
        if (!plantId.equals(principal.plantId())) {
            throw new ResourceNotFoundException("Access denied");
        }
        LocalDate target = bidDate != null ? bidDate : LocalDate.now().plusDays(1);
        return aiAdvisorService.getBidStrategy(plantId, target);
    }

    @GetMapping("/market-summary/{date}")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public AiInsightResponse marketSummary(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return aiAdvisorService.getDailyMarketSummary(date);
    }
}
