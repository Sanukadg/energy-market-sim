package com.energymarket.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "bid_results", uniqueConstraints = @UniqueConstraint(columnNames = {"schedule_date", "period", "plant_id", "market_type"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BidResult {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "schedule_date", nullable = false)
    private LocalDate scheduleDate;

    @Column(nullable = false)
    private short period;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "plant_id", nullable = false)
    private PowerPlant plant;

    @Enumerated(EnumType.STRING)
    @Column(name = "market_type", nullable = false, length = 20)
    @Builder.Default
    private MarketType marketType = MarketType.ENERGY;

    @Column(name = "accepted_capacity_mw", nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal acceptedCapacityMW = BigDecimal.ZERO;

    @Column(name = "accepted_rate_per_kwh", precision = 10, scale = 4)
    private BigDecimal acceptedRatePerKwh;

    @Column(name = "market_clearing_price", precision = 10, scale = 4)
    private BigDecimal marketClearingPrice;

    @Column(name = "energy_cost_per_kwh", precision = 10, scale = 4)
    private BigDecimal energyCostPerKwh;

    @Column(precision = 15, scale = 2)
    private BigDecimal price1;

    @Column(precision = 15, scale = 2)
    private BigDecimal price2;

    @Column(precision = 15, scale = 2)
    private BigDecimal profit1;

    @Column(precision = 15, scale = 2)
    private BigDecimal profit2;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void prePersist() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }
}
