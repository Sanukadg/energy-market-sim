package com.energymarket.dto.response;

import com.energymarket.model.FuelType;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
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
    private List<LocalDate> suspendedDates;
    private BigDecimal minBidPercent;
    private BigDecimal maxBidPercent;
    private List<Integer> allowedBidHours;
    private Instant createdAt;
}
