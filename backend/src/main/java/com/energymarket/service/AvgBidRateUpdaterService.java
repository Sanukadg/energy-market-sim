package com.energymarket.service;

import com.energymarket.model.PowerPlant;
import com.energymarket.repository.BidResultRepository;
import com.energymarket.repository.PlantRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class AvgBidRateUpdaterService {

    private final PlantRepository plantRepository;
    private final BidResultRepository bidResultRepository;

    @Scheduled(cron = "0 30 0 * * *", zone = "Asia/Colombo")
    @Transactional
    public void updateAvgBidRates() {
        LocalDate cutoff = LocalDate.now().minusDays(30);
        List<PowerPlant> plants = plantRepository.findAll();
        for (PowerPlant plant : plants) {
            Double avg = bidResultRepository.avgAcceptedRateSince(plant.getId(), cutoff);
            if (avg != null) {
                plant.setAvgBidRatePerKwh(BigDecimal.valueOf(avg));
                plantRepository.save(plant);
            }
        }
        log.info("Updated avg bid rates for {} plants", plants.size());
    }
}
