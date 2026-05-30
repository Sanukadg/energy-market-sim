package com.energymarket.util;

import com.energymarket.config.AppProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

import static org.junit.jupiter.api.Assertions.*;

class TimeServiceTest {

    private AppProperties appProperties;
    private TimeService timeService;

    @BeforeEach
    void setUp() {
        appProperties = new AppProperties();
        appProperties.setTimezone("Asia/Colombo");
        timeService = new TimeService(appProperties);
    }

    @Test
    void windowOpen_withTimeOverride() {
        appProperties.setEnableTimeOverride(true);
        LocalDate tomorrow = timeService.today().plusDays(1);
        assertTrue(timeService.isPlatformBidWindowOpen(tomorrow, Instant.now()));
    }

    @Test
    void windowOpen_within30MinutesOfPublish() {
        appProperties.setEnableTimeOverride(false);
        Instant publishedAt = Instant.now().minus(5, ChronoUnit.MINUTES);
        assertTrue(timeService.isPlatformBidWindowOpen(LocalDate.now(), publishedAt));
    }

    @Test
    void windowClosed_after30Minutes() {
        appProperties.setEnableTimeOverride(false);
        Instant publishedAt = Instant.now().minus(31, ChronoUnit.MINUTES);
        assertFalse(timeService.isPlatformBidWindowOpen(LocalDate.now(), publishedAt));
    }

    @Test
    void windowClosed_whenNotYetPublished() {
        appProperties.setEnableTimeOverride(false);
        assertFalse(timeService.isPlatformBidWindowOpen(LocalDate.now(), null));
    }

    @Test
    void zoneIsColombo() {
        assertEquals(ZoneId.of("Asia/Colombo"), timeService.getZone());
    }
}
