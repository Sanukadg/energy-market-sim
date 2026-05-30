package com.energymarket.scheduler;

import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@Slf4j
public class BidWindowCloseScheduler {

    @Scheduled(cron = "0 0 14 * * *", zone = "Asia/Colombo")
    public void onBidWindowClose() {
        log.debug("Bid submission window closed at 14:00 Asia/Colombo");
    }
}
