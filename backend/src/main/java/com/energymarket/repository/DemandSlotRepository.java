package com.energymarket.repository;

import com.energymarket.model.DemandSlot;
import com.energymarket.model.MarketType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

public interface DemandSlotRepository extends JpaRepository<DemandSlot, UUID> {

    @Query("SELECT ds FROM DemandSlot ds JOIN ds.schedule s WHERE s.scheduleDate = :date AND s.marketType = :marketType AND ds.period = :period")
    Optional<DemandSlot> findByScheduleDateAndMarketTypeAndPeriod(LocalDate date, MarketType marketType, short period);
}
