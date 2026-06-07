package com.energymarket.dto.response;

import com.energymarket.model.FuelType;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class PlantResponse {
    private UUID id;
    private String name;
    private FuelType fuelType;
    private BigDecimal totalCapacityMW;
    private BigDecimal committedCapacityMW;
    private BigDecimal nonCommittedCapacityMW;
    private BigDecimal generationCapacityCostPerDay;
    private BigDecimal avgEnergyCostPerKwh;
    private BigDecimal avgBidRatePerKwh;
    private boolean active;
    private Instant createdAt;
}
