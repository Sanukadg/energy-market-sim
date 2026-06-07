package com.energymarket.dto.response;

import com.energymarket.model.BidReasonCode;
import com.energymarket.model.BidSubmissionStatus;
import com.energymarket.model.MarketType;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Data
@Builder
public class BidSubmissionResponse {
    private UUID id;
    private UUID plantId;
    private String plantName;
    private LocalDate bidDate;
    private Instant submittedAt;
    private BidSubmissionStatus status;
    private MarketType marketType;
    private List<HourlyBidResponse> hourlyBids;

    @Data
    @Builder
    public static class HourlyBidResponse {
        private int period;
        @com.fasterxml.jackson.annotation.JsonProperty("isBidding")
        private boolean isBidding;
        private BidReasonCode reasonCode;
        private BigDecimal bidCapacityMW;
        private BigDecimal bidRatePerKwh;
    }
}
