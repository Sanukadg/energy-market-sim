package com.energymarket.repository;

import com.energymarket.model.SimulationRun;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SimulationRunRepository extends JpaRepository<SimulationRun, UUID> {
    List<SimulationRun> findAllByOrderByCreatedAtDesc();
}
