package com.energymarket.repository;

import com.energymarket.model.BidResult;
import com.energymarket.model.MarketType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BidResultRepository extends JpaRepository<BidResult, UUID> {

    @Query("SELECT br FROM BidResult br JOIN FETCH br.plant p WHERE br.scheduleDate = :scheduleDate AND br.marketType = :marketType ORDER BY br.period ASC, p.name ASC")
    List<BidResult> findByScheduleDateAndMarketTypeWithPlant(LocalDate scheduleDate, MarketType marketType);

    @Query("SELECT br FROM BidResult br JOIN FETCH br.plant WHERE br.scheduleDate = :date AND br.marketType = :marketType AND br.period = :period")
    List<BidResult> findByScheduleDateAndMarketTypeAndPeriod(LocalDate date, MarketType marketType, short period);

    List<BidResult> findByScheduleDateAndPlantIdAndMarketTypeOrderByPeriodAsc(LocalDate scheduleDate, UUID plantId, MarketType marketType);

    List<BidResult> findByScheduleDateBetweenAndMarketTypeOrderByScheduleDateAscPeriodAsc(LocalDate from, LocalDate to, MarketType marketType);

    List<BidResult> findByPlantIdAndScheduleDateBetweenAndMarketType(UUID plantId, LocalDate from, LocalDate to, MarketType marketType);

    @Query("SELECT AVG(br.acceptedRatePerKwh) FROM BidResult br WHERE br.plant.id = :plantId AND br.scheduleDate >= :since AND br.acceptedCapacityMW > 0")
    Double avgAcceptedRateSince(UUID plantId, LocalDate since);

    @Query("SELECT DISTINCT br.marketClearingPrice FROM BidResult br WHERE br.scheduleDate = :date AND br.marketType = :marketType AND br.period = :period AND br.acceptedCapacityMW > 0")
    Optional<BigDecimal> findMcpForPeriod(LocalDate date, MarketType marketType, short period);

    void deleteByScheduleDateAndMarketType(LocalDate scheduleDate, MarketType marketType);
}
