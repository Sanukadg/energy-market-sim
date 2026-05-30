package com.energymarket.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.Generated;
import org.hibernate.generator.EventType;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "demand_slots", uniqueConstraints = @UniqueConstraint(columnNames = {"schedule_id", "period"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DemandSlot {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "schedule_id", nullable = false)
    private DemandSchedule schedule;

    @Column(nullable = false)
    private short period;

    @Column(name = "total_demand_mw", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalDemandMW;

    @Column(name = "committed_capacity_mw", nullable = false, precision = 10, scale = 2)
    private BigDecimal committedCapacityMW;

    @Generated(event = EventType.INSERT)
    @Column(name = "market_capacity_mw", insertable = false, updatable = false, precision = 10, scale = 2)
    private BigDecimal marketCapacityMW;
}
