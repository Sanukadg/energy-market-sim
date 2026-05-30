package com.energymarket.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class ClearingPeriodResponse {
    private int period;
    private BigDecimal marketCapacityMW;
    private BigDecimal marketClearingPrice;
    private BigDecimal totalAllocatedMW;
    private List<AllocationResponse> allocations;
    private List<String> nonSelectedPlants;

    @Data
    @Builder
    public static class AllocationResponse {
        private String plantName;
        private BigDecimal acceptedCapacityMW;
        private BigDecimal acceptedRatePerKwh;
    }
}
