package com.energymarket.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
public class DailyReportResponse {
    private String plantName;
    private LocalDate date;
    private BigDecimal generationCapacityCostPerDay;
    private List<DailyReportRow> rows;
    private DailyReportRow totals;

    @Data
    @Builder
    public static class DailyReportRow {
        private Integer period;
        private BigDecimal acceptedCapacityMW;
        private BigDecimal acceptedRatePerKwh;
        private BigDecimal marketClearingPrice;
        private BigDecimal price1;
        private BigDecimal price2;
        private BigDecimal profit1;
        private BigDecimal profit2;
    }
}
