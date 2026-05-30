package com.energymarket.model;

import com.energymarket.simulation.BidStrategyType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "simulation_runs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SimulationRun {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(nullable = false)
    private short days;

    @Enumerated(EnumType.STRING)
    @Column(name = "default_strategy", nullable = false, length = 50)
    private BidStrategyType defaultStrategy;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "plant_strategies", columnDefinition = "jsonb")
    private Map<String, BidStrategyType> plantStrategies;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "plant_config", columnDefinition = "jsonb")
    private List<com.energymarket.dto.request.SimulationPlantInput> plantConfig;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "demand_config", columnDefinition = "jsonb")
    private com.energymarket.dto.request.SimulationDemandInput demandConfig;

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "COMPLETED";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @PrePersist
    void prePersist() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }
}
