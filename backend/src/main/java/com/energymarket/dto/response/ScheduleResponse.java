package com.energymarket.dto.response;

import com.energymarket.model.MarketType;
import com.energymarket.model.ScheduleStatus;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class ScheduleResponse {
    private UUID id;
    private LocalDate scheduleDate;
    private ScheduleStatus status;
    private MarketType marketType;
    private Instant publishedAt;
    private List<DemandSlotResponse> hourlySlots;

    @Data
    @Builder
    public static class DemandSlotResponse {
        private int period;
        private BigDecimal totalDemandMW;
        private BigDecimal committedCapacityMW;
        private BigDecimal marketCapacityMW;
    }
}
