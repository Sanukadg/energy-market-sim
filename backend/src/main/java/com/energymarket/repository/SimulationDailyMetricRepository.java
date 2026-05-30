package com.energymarket.repository;

import com.energymarket.model.SimulationDailyMetric;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface SimulationDailyMetricRepository extends JpaRepository<SimulationDailyMetric, UUID> {
    List<SimulationDailyMetric> findByRunIdOrderBySimDateAsc(UUID runId);
}
