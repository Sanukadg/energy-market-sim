package com.energymarket.service;

import com.energymarket.dto.request.UpdateOwnPlantRequest;
import com.energymarket.dto.request.UpdatePlantRequest;
import com.energymarket.dto.response.PlantResponse;
import com.energymarket.exception.ResourceNotFoundException;
import com.energymarket.model.PowerPlant;
import com.energymarket.repository.PlantRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PlantService {

    private final PlantRepository plantRepository;

    public List<PlantResponse> listActive() {
        return plantRepository.findByActiveTrue().stream().map(this::toResponse).toList();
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
                .createdAt(plant.getCreatedAt())
                .build();
    }
}
