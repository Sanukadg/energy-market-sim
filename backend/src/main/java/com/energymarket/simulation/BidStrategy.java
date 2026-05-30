package com.energymarket.simulation;

import com.energymarket.model.PowerPlant;

import java.math.BigDecimal;
import java.math.RoundingMode;

public interface BidStrategy {

    GeneratedBidSlot generate(PowerPlant plant, int period, BigDecimal marketCapacityMW, BigDecimal maxBidCapacityMW);

    static BigDecimal rate(PowerPlant plant, BidStrategyType type) {
        BigDecimal cost = plant.getAvgEnergyCostPerKwh();
        return switch (type) {
            case MARGINAL_COST -> cost;
            case MARKUP -> cost.multiply(BigDecimal.valueOf(1.15)).setScale(4, RoundingMode.HALF_UP);
            case HISTORICAL -> plant.getAvgBidRatePerKwh() != null
                    ? plant.getAvgBidRatePerKwh()
                    : cost.multiply(BigDecimal.valueOf(1.2)).setScale(4, RoundingMode.HALF_UP);
            case STRATEGIC -> {
                BigDecimal base = plant.getAvgBidRatePerKwh() != null
                        ? plant.getAvgBidRatePerKwh()
                        : cost.multiply(BigDecimal.valueOf(1.15));
                yield base.multiply(BigDecimal.valueOf(0.90)).setScale(4, RoundingMode.HALF_UP);
            }
        };
    }

    static BidStrategy of(BidStrategyType type) {
        return (plant, period, marketCapacityMW, maxBidCapacityMW) -> {
            if (maxBidCapacityMW.compareTo(BigDecimal.ZERO) <= 0) {
                return new GeneratedBidSlot(period, false, null, null);
            }
            BigDecimal capacity = maxBidCapacityMW.min(
                    marketCapacityMW.max(BigDecimal.ZERO).compareTo(BigDecimal.ZERO) > 0
                            ? marketCapacityMW
                            : maxBidCapacityMW);
            if (capacity.compareTo(BigDecimal.ZERO) <= 0) {
                capacity = maxBidCapacityMW;
            }
            BigDecimal bidRate = rate(plant, type);
            if (bidRate.compareTo(BigDecimal.ZERO) <= 0) {
                bidRate = new BigDecimal("0.01");
            }
            return new GeneratedBidSlot(period, true, capacity, bidRate);
        };
    }

    /** Default strategy by fuel type for Sri Lankan fleet mix. */
    static BidStrategyType defaultForFuel(com.energymarket.model.FuelType fuel) {
        return switch (fuel) {
            case HYDRO -> BidStrategyType.MARGINAL_COST;
            case COAL, LNG -> BidStrategyType.MARKUP;
            case BESS -> BidStrategyType.HISTORICAL;
            case DIESEL, NAPTHA, FURNACE_OIL -> BidStrategyType.STRATEGIC;
        };
    }
}
