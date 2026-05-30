package com.energymarket.dto.request;

import jakarta.validation.constraints.DecimalMin;
import lombok.Data;

import java.math.BigDecimal;

/** Fields a plant operator may update on their own plant. */
@Data
public class UpdateOwnPlantRequest {
    @DecimalMin("0.0001")
    private BigDecimal avgEnergyCostPerKwh;
    private BigDecimal avgBidRatePerKwh;
}
