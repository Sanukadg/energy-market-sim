package com.energymarket.util;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class ProfitCalculator {

    private static final BigDecimal KWH_FACTOR = BigDecimal.valueOf(1000);

    private ProfitCalculator() {}

    public static BigDecimal price1(BigDecimal acceptedCapacityMW, BigDecimal acceptedRatePerKwh) {
        return acceptedCapacityMW.multiply(acceptedRatePerKwh).multiply(KWH_FACTOR).setScale(2, RoundingMode.HALF_UP);
    }

    public static BigDecimal price2(BigDecimal acceptedCapacityMW, BigDecimal mcp) {
        return acceptedCapacityMW.multiply(mcp).multiply(KWH_FACTOR).setScale(2, RoundingMode.HALF_UP);
    }

    public static BigDecimal energyCost(BigDecimal acceptedCapacityMW, BigDecimal energyCostPerKwh) {
        return acceptedCapacityMW.multiply(energyCostPerKwh).multiply(KWH_FACTOR).setScale(2, RoundingMode.HALF_UP);
    }

    public static BigDecimal profit(BigDecimal price, BigDecimal cost) {
        return price.subtract(cost).setScale(2, RoundingMode.HALF_UP);
    }
}
