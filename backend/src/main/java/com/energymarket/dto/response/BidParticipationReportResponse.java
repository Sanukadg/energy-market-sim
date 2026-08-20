package com.energymarket.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;

@Data
@Builder
public class BidParticipationReportResponse {
    private String plantName;
    private LocalDate from;
    private LocalDate to;
    private int permittedHoursPerDay;
    private List<Row> rows;
    private Row totals;

    @Data
    @Builder
    public static class Row {
        private LocalDate date;
        private int permittedHours;
        private int biddedHours;
        private int selectedHours;
    }
}
