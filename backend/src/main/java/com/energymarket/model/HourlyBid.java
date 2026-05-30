package com.energymarket.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "hourly_bids", uniqueConstraints = @UniqueConstraint(columnNames = {"submission_id", "period"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HourlyBid {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "submission_id", nullable = false)
    private BidSubmission submission;

    @Column(nullable = false)
    private short period;

    @Column(name = "is_bidding", nullable = false)
    @Builder.Default
    private boolean isBidding = true;

    @Enumerated(EnumType.STRING)
    @Column(name = "reason_code", length = 30)
    private BidReasonCode reasonCode;

    @Column(name = "bid_capacity_mw", precision = 10, scale = 2)
    private BigDecimal bidCapacityMW;

    @Column(name = "bid_rate_per_kwh", precision = 10, scale = 4)
    private BigDecimal bidRatePerKwh;
}
