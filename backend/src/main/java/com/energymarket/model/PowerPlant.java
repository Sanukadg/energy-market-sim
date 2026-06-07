package com.energymarket.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.ColumnDefault;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "power_plants")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PowerPlant {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 150)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "fuel_type", nullable = false, length = 30)
    private FuelType fuelType;

    @Column(name = "total_capacity_mw", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalCapacityMW;

    @Column(name = "committed_capacity_mw", nullable = false, precision = 10, scale = 2)
    @ColumnDefault("0")
    @Builder.Default
    private BigDecimal committedCapacityMW = BigDecimal.ZERO;

    @Column(name = "approved_capacity_cost_per_hour", precision = 12, scale = 2)
    private BigDecimal approvedCapacityCostPerHour;

    @Column(name = "generation_capacity_cost_per_day", precision = 12, scale = 2)
    @ColumnDefault("0.00")
    @Builder.Default
    private BigDecimal generationCapacityCostPerDay = BigDecimal.ZERO;

    @Column(name = "avg_energy_cost_per_kwh", nullable = false, precision = 10, scale = 4)
    private BigDecimal avgEnergyCostPerKwh;

    @Column(name = "avg_bid_rate_per_kwh", precision = 10, scale = 4)
    private BigDecimal avgBidRatePerKwh;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "registered_by")
    private User registeredBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    @ColumnDefault("true")
    @Builder.Default
    private boolean active = true;

    @PrePersist
    void prePersist() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }

    public BigDecimal getNonCommittedCapacityMW() {
        return totalCapacityMW.subtract(committedCapacityMW);
    }
}
