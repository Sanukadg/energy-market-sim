package com.energymarket.service;

import com.energymarket.dto.request.SimulationDemandInput;
import com.energymarket.dto.request.SimulationPlantInput;
import com.energymarket.dto.response.SimulationDefaultsResponse;
import com.energymarket.exception.ResourceNotFoundException;
import com.energymarket.model.PowerPlant;
import com.energymarket.model.User;
import com.energymarket.repository.PlantRepository;
import com.energymarket.simulation.DefaultFleetProvider;
import com.energymarket.simulation.SriLankaDemandProfile;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SimulationFleetService {

    private static final UUID ADMIN_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");

    private final PlantRepository plantRepository;
    private final com.energymarket.repository.UserRepository userRepository;

    public SimulationDefaultsResponse getDefaults() {
        return DefaultFleetProvider.defaults();
    }

    /** Sync DB fleet to match submitted plant list (deactivates plants not in list). */
    @Transactional
    public List<PowerPlant> applyFleet(List<SimulationPlantInput> plants) {
        if (plants == null || plants.isEmpty()) {
            return plantRepository.findByActiveTrue();
        }

        User admin = userRepository.findById(ADMIN_ID)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found"));

        Set<String> names = plants.stream().map(SimulationPlantInput::getName).collect(Collectors.toSet());
        if (names.size() != plants.size()) {
            throw new IllegalArgumentException("Plant names must be unique");
        }

        for (PowerPlant existing : plantRepository.findAll()) {
            if (!names.contains(existing.getName())) {
                existing.setActive(false);
                plantRepository.save(existing);
            }
        }

        List<PowerPlant> active = new ArrayList<>();
        for (SimulationPlantInput input : plants) {
            if (input.getCommittedCapacityMW().compareTo(input.getTotalCapacityMW()) > 0) {
                throw new IllegalArgumentException(
                        "Committed capacity cannot exceed total for " + input.getName());
            }
            PowerPlant plant = plantRepository.findByName(input.getName()).orElse(null);
            if (plant == null) {
                plant = PowerPlant.builder()
                        .name(input.getName())
                        .registeredBy(admin)
                        .active(true)
                        .build();
            }
            plant.setFuelType(input.getFuelType());
            plant.setTotalCapacityMW(input.getTotalCapacityMW());
            plant.setCommittedCapacityMW(input.getCommittedCapacityMW());
            plant.setAvgEnergyCostPerKwh(input.getAvgEnergyCostPerKwh());
            plant.setAvgBidRatePerKwh(input.getAvgBidRatePerKwh());
            plant.setActive(true);
            active.add(plantRepository.save(plant));
        }
        return active;
    }

    @Transactional
    public List<PowerPlant> restoreDefaultFleet() {
        List<SimulationPlantInput> inputs = DefaultFleetProvider.DEFAULT_PLANTS.stream()
                .map(this::toInput)
                .toList();
        return applyFleet(inputs);
    }

    public ResolvedDemand resolveDemand(SimulationDemandInput demand) {
        if (demand == null) {
            return new ResolvedDemand(
                    SriLankaDemandProfile.COMMITTED_CAPACITY_MW,
                    SriLankaDemandProfile.HOURLY_DEMAND);
        }
        if (demand.getHourlyDemand().size() != 24) {
            throw new IllegalArgumentException("Hourly demand must have exactly 24 values");
        }
        return new ResolvedDemand(demand.getCommittedCapacityMW(), demand.getHourlyDemand());
    }

    private SimulationPlantInput toInput(SimulationDefaultsResponse.PlantConfig c) {
        SimulationPlantInput input = new SimulationPlantInput();
        input.setName(c.getName());
        input.setFuelType(c.getFuelType());
        input.setTotalCapacityMW(c.getTotalCapacityMW());
        input.setCommittedCapacityMW(c.getCommittedCapacityMW());
        input.setAvgEnergyCostPerKwh(c.getAvgEnergyCostPerKwh());
        input.setAvgBidRatePerKwh(c.getAvgBidRatePerKwh());
        return input;
    }

    public record ResolvedDemand(BigDecimal committedCapacityMW, List<BigDecimal> hourlyDemand) {}
}
