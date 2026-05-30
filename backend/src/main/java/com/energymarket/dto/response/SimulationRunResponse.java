package com.energymarket.dto.response;

import com.energymarket.simulation.BidStrategyType;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
public class SimulationRunResponse {
    private UUID id;
    private String name;
    private LocalDate startDate;
    private short days;
    private BidStrategyType defaultStrategy;
    private Map<String, BidStrategyType> plantStrategies;
    private String status;
    private Instant createdAt;
    private Instant completedAt;
    private SimulationSummary summary;
    private List<DailyMetricResponse> dailyMetrics;
    private List<PlantMetricResponse> plantMetrics;

    @Data
    @Builder
    public static class SimulationSummary {
        private BigDecimal avgMcpOverall;
        private BigDecimal avgDailySystemCost;
        private BigDecimal totalDispatchedMwh;
        private String topPerformerByProfit;
        private String marginalPlantMostOften;
    }

    @Data
    @Builder
    public static class DailyMetricResponse {
        private LocalDate date;
        private BigDecimal avgMcp;
        private BigDecimal minMcp;
        private BigDecimal maxMcp;
        private BigDecimal peakPeriodMcp;
        private BigDecimal totalDispatchedMwh;
        private BigDecimal totalSystemCost;
    }

    @Data
    @Builder
    public static class PlantMetricResponse {
        private UUID plantId;
        private String plantName;
        private String fuelType;
        private BidStrategyType strategyUsed;
        private BigDecimal totalAcceptedMwh;
        private BigDecimal totalProfit1;
        private BigDecimal totalProfit2;
        private short dispatchHours;
        private BigDecimal avgBidRate;
        private BigDecimal marketSharePct;
    }
}
