package com.energymarket.simulation;

import com.energymarket.dto.response.SimulationDefaultsResponse;
import com.energymarket.model.FuelType;

import java.math.BigDecimal;
import java.util.List;

/** Spec §4 / V2 seed: default 10-plant Sri Lankan fleet. */
public final class DefaultFleetProvider {

    private DefaultFleetProvider() {}

    public static SimulationDefaultsResponse defaults() {
        return SimulationDefaultsResponse.builder()
                .committedCapacityMW(SriLankaDemandProfile.COMMITTED_CAPACITY_MW)
                .hourlyDemand(SriLankaDemandProfile.HOURLY_DEMAND.stream().map(BigDecimal::doubleValue).toList())
                .plants(DEFAULT_PLANTS)
                .build();
    }

    public static final List<SimulationDefaultsResponse.PlantConfig> DEFAULT_PLANTS = List.of(
            plant("Plant 1", FuelType.COAL, 300, 0, 35.5, 44.0),
            plant("Plant 2", FuelType.DIESEL, 240, 0, 42.0, 48.5),
            plant("Plant 3", FuelType.LNG, 350, 50, 28.0, 38.0),
            plant("Plant 4", FuelType.HYDRO, 180, 180, 5.0, 4.5),
            plant("Plant 5", FuelType.BESS, 100, 0, 15.0, 25.0),
            plant("Plant 6", FuelType.HYDRO, 210, 0, 4.5, 4.5),
            plant("Plant 7", FuelType.NAPTHA, 200, 0, 38.0, 45.0),
            plant("Plant 8", FuelType.FURNACE_OIL, 150, 0, 40.0, 47.0),
            plant("Plant 9", FuelType.COAL, 280, 100, 33.0, 42.0),
            plant("Plant 10", FuelType.LNG, 320, 0, 27.5, 37.0)
    );

    private static SimulationDefaultsResponse.PlantConfig plant(
            String name, FuelType fuel, double total, double committed, double cost, Double avgBid) {
        return SimulationDefaultsResponse.PlantConfig.builder()
                .name(name)
                .fuelType(fuel)
                .totalCapacityMW(BigDecimal.valueOf(total))
                .committedCapacityMW(BigDecimal.valueOf(committed))
                .avgEnergyCostPerKwh(BigDecimal.valueOf(cost))
                .avgBidRatePerKwh(avgBid != null ? BigDecimal.valueOf(avgBid) : null)
                .build();
    }
}
