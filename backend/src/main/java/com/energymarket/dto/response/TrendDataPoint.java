package com.energymarket.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Builder
public class TrendDataPoint {
    private LocalDate date;
    private Integer period;
    private BigDecimal marketClearingPrice;
    private String plantName;
}
