package com.energymarket.simulation;

import com.energymarket.model.FuelType;
import com.energymarket.model.PowerPlant;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class BidStrategyTest {

    @Test
    void marginalCost_bidsAtEnergyCost() {
        PowerPlant plant = plant(FuelType.COAL, "35.5", "300");
        var slot = BidStrategy.of(BidStrategyType.MARGINAL_COST)
                .generate(plant, 1, new BigDecimal("450"), new BigDecimal("300"));
        assertTrue(slot.isBidding());
        assertEquals(new BigDecimal("35.5"), slot.bidRatePerKwh());
    }

    @Test
    void strategic_bidsBelowHistorical() {
        PowerPlant plant = plant(FuelType.DIESEL, "42.0", "240");
        plant.setAvgBidRatePerKwh(new BigDecimal("48.5"));
        var slot = BidStrategy.of(BidStrategyType.STRATEGIC)
                .generate(plant, 1, new BigDecimal("450"), new BigDecimal("240"));
        assertTrue(slot.bidRatePerKwh().compareTo(new BigDecimal("48.5")) < 0);
    }

    @Test
    void zeroCapacity_plantDoesNotBid() {
        PowerPlant plant = plant(FuelType.HYDRO, "5.0", "0");
        plant.setCommittedCapacityMW(new BigDecimal("180"));
        plant.setTotalCapacityMW(new BigDecimal("180"));
        var slot = BidStrategy.of(BidStrategyType.MARGINAL_COST)
                .generate(plant, 1, new BigDecimal("450"), BigDecimal.ZERO);
        assertFalse(slot.isBidding());
    }

    private PowerPlant plant(FuelType fuel, String cost, String capacity) {
        return PowerPlant.builder()
                .id(UUID.randomUUID())
                .name("Test")
                .fuelType(fuel)
                .avgEnergyCostPerKwh(new BigDecimal(cost))
                .totalCapacityMW(new BigDecimal(capacity))
                .committedCapacityMW(BigDecimal.ZERO)
                .active(true)
                .build();
    }
}
