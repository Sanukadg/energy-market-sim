package com.energymarket.controller;

import com.energymarket.dto.request.PublishScheduleRequest;
import com.energymarket.dto.response.ScheduleResponse;
import com.energymarket.model.MarketType;
import com.energymarket.model.ScheduleStatus;
import com.energymarket.security.UserPrincipal;
import com.energymarket.service.DemandScheduleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/schedules")
@RequiredArgsConstructor
public class DemandScheduleController {

    private final DemandScheduleService scheduleService;

    @PostMapping
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public ScheduleResponse create(@Valid @RequestBody PublishScheduleRequest request,
                                   @AuthenticationPrincipal UserPrincipal principal) {
        return scheduleService.createSchedule(request, principal.userId());
    }

    @GetMapping("/{date}")
    public ScheduleResponse get(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                @RequestParam(defaultValue = "ENERGY") MarketType marketType) {
        return scheduleService.getSchedule(date, marketType);
    }

    @GetMapping
    public Page<ScheduleResponse> list(@RequestParam(required = false) ScheduleStatus status, Pageable pageable) {
        return scheduleService.listSchedules(status, pageable);
    }

    @PatchMapping("/{date}/publish")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public ScheduleResponse publish(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                      @RequestParam(defaultValue = "ENERGY") MarketType marketType,
                                      @AuthenticationPrincipal UserPrincipal principal) {
        return scheduleService.publish(date, marketType, principal.userId());
    }
}
