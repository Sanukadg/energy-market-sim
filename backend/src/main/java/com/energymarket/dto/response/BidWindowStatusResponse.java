package com.energymarket.dto.response;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.time.LocalDate;

@Data
@Builder
public class BidWindowStatusResponse {
    private LocalDate scheduleDate;
    private boolean open;
    private boolean schedulePublished;
    private Instant publishedAt;
    private Instant closesAt;
    private long secondsRemaining;
    private String message;
}
