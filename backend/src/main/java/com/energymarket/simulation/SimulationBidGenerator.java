package com.energymarket.simulation;

import com.energymarket.model.DemandSchedule;
import com.energymarket.model.MarketType;
import com.energymarket.model.PowerPlant;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.*;

@Component
public class SimulationBidGenerator {

    public List<GeneratedBidSlot> generateDailyBids(
            PowerPlant plant,
            BidStrategyType strategy,
            DemandSchedule schedule,
            MarketType marketType) {

        BidStrategy bidStrategy = BidStrategy.of(strategy);
        BigDecimal maxCapacity = marketType == MarketType.ANCILLARY
                ? plant.getCommittedCapacityMW()
                : plant.getNonCommittedCapacityMW();

        List<GeneratedBidSlot> slots = new ArrayList<>();
        for (var demandSlot : schedule.getHourlySlots()) {
            int period = demandSlot.getPeriod();
            BigDecimal marketCap = demandSlot.getMarketCapacityMW() != null
                    ? demandSlot.getMarketCapacityMW()
                    : demandSlot.getTotalDemandMW().subtract(demandSlot.getCommittedCapacityMW()).max(BigDecimal.ZERO);
            slots.add(bidStrategy.generate(plant, period, marketCap, maxCapacity));
        }
        return slots;
    }

    public Map<UUID, BidStrategyType> resolveStrategies(
            List<PowerPlant> plants,
            BidStrategyType defaultStrategy,
            Map<UUID, BidStrategyType> overrides) {

        Map<UUID, BidStrategyType> resolved = new HashMap<>();
        for (PowerPlant plant : plants) {
            if (overrides != null && overrides.containsKey(plant.getId())) {
                resolved.put(plant.getId(), overrides.get(plant.getId()));
            } else if (defaultStrategy != null) {
                resolved.put(plant.getId(), defaultStrategy);
            } else {
                resolved.put(plant.getId(), BidStrategy.defaultForFuel(plant.getFuelType()));
            }
        }
        return resolved;
    }
}
