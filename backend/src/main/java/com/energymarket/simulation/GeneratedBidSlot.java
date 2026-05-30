package com.energymarket.simulation;

import java.math.BigDecimal;

public record GeneratedBidSlot(
        int period,
        boolean isBidding,
        BigDecimal bidCapacityMW,
        BigDecimal bidRatePerKwh
) {}
