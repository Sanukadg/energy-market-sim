package com.energymarket.repository;

import com.energymarket.model.DemandSchedule;
import com.energymarket.model.MarketType;
import com.energymarket.model.ScheduleStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

public interface DemandScheduleRepository extends JpaRepository<DemandSchedule, UUID> {
    Optional<DemandSchedule> findByScheduleDateAndMarketType(LocalDate scheduleDate, MarketType marketType);
    Optional<DemandSchedule> findByScheduleDate(LocalDate scheduleDate);

    @Query("SELECT ds FROM DemandSchedule ds LEFT JOIN FETCH ds.hourlySlots WHERE ds.scheduleDate = :date AND ds.marketType = :marketType")
    Optional<DemandSchedule> findByScheduleDateAndMarketTypeWithSlots(LocalDate date, MarketType marketType);

    Page<DemandSchedule> findByStatus(ScheduleStatus status, Pageable pageable);
}
