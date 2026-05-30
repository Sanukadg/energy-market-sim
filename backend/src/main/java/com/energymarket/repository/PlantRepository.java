package com.energymarket.repository;

import com.energymarket.model.PowerPlant;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PlantRepository extends JpaRepository<PowerPlant, UUID> {
    List<PowerPlant> findByActiveTrue();
    Optional<PowerPlant> findByName(String name);
    boolean existsByName(String name);
}
