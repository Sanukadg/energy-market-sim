package com.energymarket.dto.response;

import com.energymarket.model.MarketType;
import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
public class ClearingResultResponse {
    private LocalDate scheduleDate;
    private MarketType marketType;
    private List<ClearingPeriodResponse> periods;
}
