package com.energymarket.util;

import com.energymarket.config.AppProperties;
import com.energymarket.dto.response.BidWindowStatusResponse;
import com.energymarket.model.DemandSchedule;
import com.energymarket.model.ScheduleStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.*;
import java.time.temporal.ChronoUnit;

@Component
@RequiredArgsConstructor
public class TimeService {

    public static final int BID_WINDOW_MINUTES = 30;

    private final AppProperties appProperties;

    public ZoneId getZone() {
        return ZoneId.of(appProperties.getTimezone());
    }

    public LocalDate today() {
        return LocalDate.now(getZone());
    }

    public Instant now() {
        return Instant.now();
    }

    /** Live platform: 30-minute window after schedule publication for that schedule date. */
    public boolean isPlatformBidWindowOpen(LocalDate bidDate, Instant schedulePublishedAt) {
        if (schedulePublishedAt == null) {
            return false;
        }
        if (appProperties.isEnableTimeOverride()) {
            return true;
        }
        Instant closesAt = schedulePublishedAt.plus(BID_WINDOW_MINUTES, ChronoUnit.MINUTES);
        return !now().isBefore(schedulePublishedAt) && now().isBefore(closesAt);
    }

    public BidWindowStatusResponse windowStatus(DemandSchedule schedule) {
        if (schedule == null || schedule.getStatus() != ScheduleStatus.PUBLISHED || schedule.getPublishedAt() == null) {
            return BidWindowStatusResponse.builder()
                    .scheduleDate(schedule != null ? schedule.getScheduleDate() : null)
                    .open(false)
                    .schedulePublished(false)
                    .message("No published schedule for this date")
                    .build();
        }

        Instant publishedAt = schedule.getPublishedAt();
        Instant closesAt = publishedAt.plus(BID_WINDOW_MINUTES, ChronoUnit.MINUTES);
        Instant now = now();
        boolean open = isPlatformBidWindowOpen(schedule.getScheduleDate(), publishedAt);
        long secondsRemaining = open ? ChronoUnit.SECONDS.between(now, closesAt) : 0;

        String message = open
                ? "Bid window open — submit within " + (secondsRemaining / 60) + " minutes"
                : now.isBefore(publishedAt)
                    ? "Bidding opens when NSO publishes the schedule"
                    : "Bid window closed";

        return BidWindowStatusResponse.builder()
                .scheduleDate(schedule.getScheduleDate())
                .open(open)
                .schedulePublished(true)
                .publishedAt(publishedAt)
                .closesAt(closesAt)
                .secondsRemaining(Math.max(0, secondsRemaining))
                .message(message)
                .build();
    }

    /** Simulation / legacy: kept for tests. */
    public boolean isWindowOpen(LocalDate targetDate, Instant schedulePublishedAt) {
        if (appProperties.isEnableTimeOverride()) {
            return true;
        }
        return isPlatformBidWindowOpen(targetDate, schedulePublishedAt);
    }
}
