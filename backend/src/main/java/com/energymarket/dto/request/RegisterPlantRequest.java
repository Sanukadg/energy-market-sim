package com.energymarket.dto.request;

import com.energymarket.model.FuelType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class RegisterPlantRequest {
    @NotBlank
    private String plantName;
    @NotNull
    private FuelType fuelType;
    @NotNull
    @DecimalMin("0.01")
    private BigDecimal totalCapacityMW;
    @NotNull
    @DecimalMin("0")
    private BigDecimal committedCapacityMW;
    @NotNull
    @DecimalMin("0.0001")
    private BigDecimal avgEnergyCostPerKwh;
    @NotNull
    @DecimalMin("0")
    private BigDecimal generationCapacityCostPerDay;
    @NotBlank
    private String operatorUsername;
    @NotBlank
    private String operatorPassword;
}
