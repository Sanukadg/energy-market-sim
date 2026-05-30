package com.energymarket.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

@Data
public class SimulationDemandInput {
    @NotNull
    @DecimalMin("0")
    private BigDecimal committedCapacityMW;
    @NotNull
    @Size(min = 24, max = 24)
    private List<BigDecimal> hourlyDemand;
}
