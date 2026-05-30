package com.energymarket.controller;

import com.energymarket.dto.response.ClearingPeriodResponse;
import com.energymarket.dto.response.ClearingResultResponse;
import com.energymarket.model.MarketType;
import com.energymarket.service.ClearingEngineService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/clearing")
@RequiredArgsConstructor
public class ClearingController {

    private final ClearingEngineService clearingEngineService;

    @PostMapping("/{date}/run")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public ClearingResultResponse run(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                      @RequestParam(defaultValue = "ENERGY") MarketType marketType) {
        clearingEngineService.runDailyClearing(date, marketType);
        return clearingEngineService.getDailyResults(date, marketType);
    }

    @GetMapping("/{date}/results")
    public ClearingResultResponse getResults(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                             @RequestParam(defaultValue = "ENERGY") MarketType marketType) {
        return clearingEngineService.getDailyResults(date, marketType);
    }

    @GetMapping("/{date}/period/{period}")
    public ClearingPeriodResponse getPeriod(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                            @PathVariable short period,
                                            @RequestParam(defaultValue = "ENERGY") MarketType marketType) {
        return clearingEngineService.getPeriodResults(date, period, marketType);
    }
}
