package com.energymarket.dto.request;

import com.energymarket.model.MarketType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
public class PublishScheduleRequest {
    @NotNull
    private LocalDate scheduleDate;
    @NotNull
    private BigDecimal committedCapacityMW;
    @NotNull
    @Size(min = 24, max = 24)
    private List<BigDecimal> hourlyDemand;
    private MarketType marketType = MarketType.ENERGY;
    private boolean publish = true;
}
