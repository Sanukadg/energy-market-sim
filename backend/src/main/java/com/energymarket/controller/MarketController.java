package com.energymarket.controller;

import com.energymarket.dto.response.BidWindowStatusResponse;
import com.energymarket.model.MarketType;
import com.energymarket.service.DemandScheduleService;
import com.energymarket.util.TimeService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/market")
@RequiredArgsConstructor
public class MarketController {

    private final DemandScheduleService demandScheduleService;
    private final TimeService timeService;

    @GetMapping("/bid-window/{date}")
    public BidWindowStatusResponse bidWindow(
            @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(defaultValue = "ENERGY") MarketType marketType) {
        return demandScheduleService.findPublishedSchedule(date, marketType)
                .map(timeService::windowStatus)
                .orElse(BidWindowStatusResponse.builder()
                        .scheduleDate(date)
                        .open(false)
                        .schedulePublished(false)
                        .message("No published schedule for this date")
                        .build());
    }
}
