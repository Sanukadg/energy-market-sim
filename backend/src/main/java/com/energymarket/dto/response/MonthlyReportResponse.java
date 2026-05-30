package com.energymarket.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

@Data
@Builder
public class MonthlyReportResponse {
    private String plantName;
    private YearMonth month;
    private List<MonthlyReportRow> rows;
    private MonthlyReportRow totals;

    @Data
    @Builder
    public static class MonthlyReportRow {
        private String label;
        private LocalDate date;
        private BigDecimal acceptedMWh;
        private BigDecimal dailyPrice1;
        private BigDecimal dailyPrice2;
        private BigDecimal dailyProfit1;
        private BigDecimal dailyProfit2;
    }
}
