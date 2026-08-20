package com.energymarket.service;

import com.energymarket.dto.request.UpdateBidConstraintsRequest;
import com.energymarket.dto.request.UpdateOwnPlantRequest;
import com.energymarket.dto.request.UpdatePlantRequest;
import com.energymarket.dto.response.PlantResponse;
import com.energymarket.exception.ResourceNotFoundException;
import com.energymarket.model.PowerPlant;
import com.energymarket.repository.PlantRepository;
import com.energymarket.util.TimeService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PlantService {

    private final PlantRepository plantRepository;
    private final TimeService timeService;

    public List<PlantResponse> listActive() {
        return plantRepository.findByActiveTrue().stream().map(this::toResponse).toList();
    }

    public List<PlantResponse> listAll() {
        return plantRepository.findAll().stream()
                .sorted(Comparator.comparing(PowerPlant::getName))
                .map(this::toResponse).toList();
    }

    public PlantResponse get(UUID id) {
        return toResponse(findPlant(id));
    }

    @Transactional
    public PlantResponse updateOwn(UUID plantId, UpdateOwnPlantRequest request) {
        PowerPlant plant = findPlant(plantId);
        if (request.getAvgEnergyCostPerKwh() != null) {
            plant.setAvgEnergyCostPerKwh(request.getAvgEnergyCostPerKwh());
        }
        if (request.getAvgBidRatePerKwh() != null) {
            plant.setAvgBidRatePerKwh(request.getAvgBidRatePerKwh());
        }
        return toResponse(plantRepository.save(plant));
    }

    @Transactional
    public PlantResponse update(UUID id, UpdatePlantRequest request) {
        PowerPlant plant = findPlant(id);
        if (request.getName() != null) {
            plant.setName(request.getName());
        }
        if (request.getFuelType() != null) {
            plant.setFuelType(request.getFuelType());
        }
        if (request.getTotalCapacityMW() != null) {
            plant.setTotalCapacityMW(request.getTotalCapacityMW());
        }
        if (request.getCommittedCapacityMW() != null) {
            plant.setCommittedCapacityMW(request.getCommittedCapacityMW());
        }
        if (request.getGenerationCapacityCostPerDay() != null) {
            plant.setGenerationCapacityCostPerDay(request.getGenerationCapacityCostPerDay());
        }
        if (request.getAvgEnergyCostPerKwh() != null) {
            plant.setAvgEnergyCostPerKwh(request.getAvgEnergyCostPerKwh());
        }
        if (plant.getCommittedCapacityMW().compareTo(plant.getTotalCapacityMW()) > 0) {
            throw new IllegalArgumentException("Committed capacity cannot exceed total capacity");
        }
        return toResponse(plantRepository.save(plant));
    }

    @Transactional
    public void deactivate(UUID id) {
        PowerPlant plant = findPlant(id);
        plant.setActive(false);
        plantRepository.save(plant);
    }

    @Transactional
    public PlantResponse disable(UUID id) {
        PowerPlant plant = findPlant(id);
        plant.setActive(false);
        plant.getSuspendedDates().clear();
        return toResponse(plantRepository.save(plant));
    }

    @Transactional
    public PlantResponse enable(UUID id) {
        PowerPlant plant = findPlant(id);
        plant.setActive(true);
        plant.getSuspendedDates().clear();
        return toResponse(plantRepository.save(plant));
    }

    @Transactional
    public PlantResponse suspend(UUID id, List<LocalDate> dates) {
        LocalDate today = timeService.today();
        if (dates.stream().anyMatch(d -> d.isBefore(today))) {
            throw new IllegalArgumentException("Suspension dates must be today or in the future");
        }
        PowerPlant plant = findPlant(id);
        plant.getSuspendedDates().addAll(dates);
        return toResponse(plantRepository.save(plant));
    }

    @Transactional
    public PlantResponse unsuspend(UUID id, List<LocalDate> dates) {
        PowerPlant plant = findPlant(id);
        if (dates == null || dates.isEmpty()) {
            plant.getSuspendedDates().clear();
        } else {
            plant.getSuspendedDates().removeAll(dates);
        }
        return toResponse(plantRepository.save(plant));
    }

    @Transactional
    public PlantResponse updateBidConstraints(UUID id, UpdateBidConstraintsRequest request) {
        if (request.getMinBidPercent() != null && request.getMaxBidPercent() != null
                && request.getMinBidPercent().compareTo(request.getMaxBidPercent()) > 0) {
            throw new IllegalArgumentException("Minimum bid percent cannot exceed maximum bid percent");
        }
        List<Integer> hours = request.getAllowedBidHours();
        if (hours != null && hours.stream().anyMatch(h -> h < 1 || h > 24)) {
            throw new IllegalArgumentException("Allowed bid hours must be between 1 and 24");
        }

        PowerPlant plant = findPlant(id);
        plant.setMinBidPercent(request.getMinBidPercent());
        plant.setMaxBidPercent(request.getMaxBidPercent());
        plant.getAllowedBidHours().clear();
        if (hours != null) {
            plant.getAllowedBidHours().addAll(hours.stream().map(Integer::shortValue).collect(Collectors.toSet()));
        }
        return toResponse(plantRepository.save(plant));
    }

    public PowerPlant findPlant(UUID id) {
        return plantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Plant not found"));
    }

    public PlantResponse toResponse(PowerPlant plant) {
        return PlantResponse.builder()
                .id(plant.getId())
                .name(plant.getName())
                .fuelType(plant.getFuelType())
                .totalCapacityMW(plant.getTotalCapacityMW())
                .committedCapacityMW(plant.getCommittedCapacityMW())
                .nonCommittedCapacityMW(plant.getNonCommittedCapacityMW())
                .generationCapacityCostPerDay(plant.getGenerationCapacityCostPerDay())
                .avgEnergyCostPerKwh(plant.getAvgEnergyCostPerKwh())
                .avgBidRatePerKwh(plant.getAvgBidRatePerKwh())
                .active(plant.isActive())
                .suspendedDates(plant.getSuspendedDates().stream().sorted().collect(Collectors.toList()))
                .minBidPercent(plant.getMinBidPercent())
                .maxBidPercent(plant.getMaxBidPercent())
                .allowedBidHours(plant.getAllowedBidHours().stream().map(Short::intValue).sorted().collect(Collectors.toList()))
                .createdAt(plant.getCreatedAt())
                .build();
    }
}
