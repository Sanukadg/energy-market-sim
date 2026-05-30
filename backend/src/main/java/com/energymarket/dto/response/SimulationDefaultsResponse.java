package com.energymarket.dto.response;

import com.energymarket.model.FuelType;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
public class SimulationDefaultsResponse {
    private BigDecimal committedCapacityMW;
    private List<Double> hourlyDemand;
    private List<PlantConfig> plants;

    @Data
    @Builder
    public static class PlantConfig {
        private String name;
        private FuelType fuelType;
        private BigDecimal totalCapacityMW;
        private BigDecimal committedCapacityMW;
        private BigDecimal avgEnergyCostPerKwh;
        private BigDecimal avgBidRatePerKwh;
    }
}
