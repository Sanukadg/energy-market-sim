package com.energymarket.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "simulation_daily_metrics", uniqueConstraints = @UniqueConstraint(columnNames = {"run_id", "sim_date"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SimulationDailyMetric {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "run_id", nullable = false)
    private SimulationRun run;

    @Column(name = "sim_date", nullable = false)
    private LocalDate simDate;

    @Column(name = "avg_mcp", precision = 10, scale = 4)
    private BigDecimal avgMcp;

    @Column(name = "min_mcp", precision = 10, scale = 4)
    private BigDecimal minMcp;

    @Column(name = "max_mcp", precision = 10, scale = 4)
    private BigDecimal maxMcp;

    @Column(name = "peak_period_mcp", precision = 10, scale = 4)
    private BigDecimal peakPeriodMcp;

    @Column(name = "total_dispatched_mwh", precision = 12, scale = 2)
    private BigDecimal totalDispatchedMwh;

    @Column(name = "total_system_cost", precision = 18, scale = 2)
    private BigDecimal totalSystemCost;
}
