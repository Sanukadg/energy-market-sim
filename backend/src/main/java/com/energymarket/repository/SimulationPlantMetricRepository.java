package com.energymarket.repository;

import com.energymarket.model.SimulationPlantMetric;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface SimulationPlantMetricRepository extends JpaRepository<SimulationPlantMetric, UUID> {

    @Query("SELECT m FROM SimulationPlantMetric m JOIN FETCH m.plant WHERE m.run.id = :runId ORDER BY m.totalProfit2 DESC")
    List<SimulationPlantMetric> findByRunIdWithPlant(UUID runId);
}
