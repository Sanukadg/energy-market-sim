package com.energymarket.dto.request;

import com.energymarket.model.BidReasonCode;
import com.energymarket.model.MarketType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class SubmitBidRequest {
    @NotNull
    private LocalDate bidDate;
    private MarketType marketType = MarketType.ENERGY;
    @NotNull
    @Size(min = 24, max = 24)
    private List<HourlyBidSlotRequest> slots;

    @Data
    public static class HourlyBidSlotRequest {
        @Min(1) @Max(24)
        private int period;
        @com.fasterxml.jackson.annotation.JsonProperty("isBidding")
        private boolean isBidding = true;
        private BidReasonCode reasonCode;
        private BigDecimal bidCapacityMW;
        private BigDecimal bidRatePerKwh;
    }
}
