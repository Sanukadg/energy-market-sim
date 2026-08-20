package com.energymarket.dto.request;

import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/**
 * minBidPercent / maxBidPercent are offsets from avgEnergyCostPerKwh, e.g. -20 means 20% below.
 * Null clears the corresponding bound. allowedBidHours empty/null means all 24 hours are permitted.
 */
@Data
public class UpdateBidConstraintsRequest {
    private BigDecimal minBidPercent;
    private BigDecimal maxBidPercent;
    private List<Integer> allowedBidHours;
}
