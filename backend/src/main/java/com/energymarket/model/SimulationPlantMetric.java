package com.energymarket.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "simulation_plant_metrics", uniqueConstraints = @UniqueConstraint(columnNames = {"run_id", "plant_id"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SimulationPlantMetric {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "run_id", nullable = false)
    private SimulationRun run;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "plant_id", nullable = false)
    private PowerPlant plant;

    @Column(name = "total_accepted_mwh", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal totalAcceptedMwh = BigDecimal.ZERO;

    @Column(name = "total_profit1", nullable = false, precision = 18, scale = 2)
    @Builder.Default
    private BigDecimal totalProfit1 = BigDecimal.ZERO;

    @Column(name = "total_profit2", nullable = false, precision = 18, scale = 2)
    @Builder.Default
    private BigDecimal totalProfit2 = BigDecimal.ZERO;

    @Column(name = "dispatch_hours", nullable = false)
    @Builder.Default
    private short dispatchHours = 0;

    @Column(name = "avg_bid_rate", precision = 10, scale = 4)
    private BigDecimal avgBidRate;
}
