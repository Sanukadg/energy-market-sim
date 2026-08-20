package com.energymarket.controller;

import com.energymarket.dto.response.BidParticipationReportResponse;
import com.energymarket.dto.response.DailyReportResponse;
import com.energymarket.dto.response.MarketCostComparisonResponse;
import com.energymarket.dto.response.MonthlyReportResponse;
import com.energymarket.dto.response.TrendDataPoint;
import com.energymarket.exception.ResourceNotFoundException;
import com.energymarket.model.MarketType;
import com.energymarket.security.UserPrincipal;
import com.energymarket.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/daily/{plantId}/{date}")
    @PreAuthorize("hasAnyRole('NSO_ADMIN','PLANT_OPERATOR')")
    public DailyReportResponse daily(@PathVariable UUID plantId,
                                     @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                     @RequestParam(defaultValue = "ENERGY") MarketType marketType,
                                     @AuthenticationPrincipal UserPrincipal principal) {
        enforcePlantAccess(principal, plantId);
        return reportService.getDailyReport(plantId, date, marketType);
    }

    @GetMapping("/monthly/{plantId}/{yearMonth}")
    @PreAuthorize("hasAnyRole('NSO_ADMIN','PLANT_OPERATOR')")
    public MonthlyReportResponse monthly(@PathVariable UUID plantId,
                                         @PathVariable YearMonth yearMonth,
                                         @RequestParam(defaultValue = "ENERGY") MarketType marketType,
                                         @AuthenticationPrincipal UserPrincipal principal) {
        enforcePlantAccess(principal, plantId);
        return reportService.getMonthlyReport(plantId, yearMonth, marketType);
    }

    @GetMapping("/monthly/all/{yearMonth}")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public MonthlyReportResponse monthlyAll(@PathVariable YearMonth yearMonth,
                                            @RequestParam(defaultValue = "ENERGY") MarketType marketType) {
        return reportService.getMonthlyReportAllPlants(yearMonth, marketType);
    }

    @GetMapping("/trends/{date_from}/{date_to}")
    public List<TrendDataPoint> trends(@PathVariable("date_from") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                       @PathVariable("date_to") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                       @RequestParam(required = false) UUID plantId,
                                       @RequestParam(defaultValue = "ENERGY") MarketType marketType) {
        return reportService.getClearingPriceTrend(from, to, plantId, marketType);
    }

    @GetMapping("/market-comparison/{yearMonth}")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public MarketCostComparisonResponse marketComparison(@PathVariable YearMonth yearMonth,
                                                           @RequestParam(defaultValue = "ENERGY") MarketType marketType) {
        return reportService.getMarketCostComparison(yearMonth, marketType);
    }

    @GetMapping("/bid-participation/{plantId}/{from}/{to}")
    @PreAuthorize("hasAnyRole('NSO_ADMIN','PLANT_OPERATOR')")
    public BidParticipationReportResponse bidParticipation(@PathVariable UUID plantId,
                                     @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                     @PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                                     @RequestParam(defaultValue = "ENERGY") MarketType marketType,
                                     @AuthenticationPrincipal UserPrincipal principal) {
        enforcePlantAccess(principal, plantId);
        return reportService.getBidParticipationReport(plantId, from, to, marketType);
    }

    @GetMapping("/daily/{date}/export")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public ResponseEntity<String> exportDaily(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                              @RequestParam(defaultValue = "ENERGY") MarketType marketType) {
        String csv = reportService.exportDailyCsv(date, marketType);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=clearing-" + date + ".csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csv);
    }

    private void enforcePlantAccess(UserPrincipal principal, UUID plantId) {
        if (principal.isPlantOperator() && !plantId.equals(principal.plantId())) {
            throw new ResourceNotFoundException("Access denied to plant report");
        }
    }
}
