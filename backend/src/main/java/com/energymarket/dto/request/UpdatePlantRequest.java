package com.energymarket.dto.request;

import com.energymarket.model.FuelType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class UpdatePlantRequest {
    private String name;
    private FuelType fuelType;
    @DecimalMin("0.01")
    private BigDecimal totalCapacityMW;
    @DecimalMin("0")
    private BigDecimal committedCapacityMW;
    @DecimalMin("0")
    private BigDecimal generationCapacityCostPerDay;
    @DecimalMin("0.0001")
    private BigDecimal avgEnergyCostPerKwh;
}
