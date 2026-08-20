package com.energymarket.repository;

import com.energymarket.model.BidSubmission;
import com.energymarket.model.BidSubmissionStatus;
import com.energymarket.model.MarketType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BidSubmissionRepository extends JpaRepository<BidSubmission, UUID> {

    Optional<BidSubmission> findByPlantIdAndBidDateAndMarketType(UUID plantId, LocalDate bidDate, MarketType marketType);

    @Query("SELECT bs FROM BidSubmission bs LEFT JOIN FETCH bs.hourlyBids WHERE bs.plant.id = :plantId AND bs.bidDate = :bidDate AND bs.marketType = :marketType")
    Optional<BidSubmission> findByPlantIdAndBidDateAndMarketTypeWithBids(UUID plantId, LocalDate bidDate, MarketType marketType);

    @Query("SELECT bs FROM BidSubmission bs LEFT JOIN FETCH bs.hourlyBids WHERE bs.plant.id = :plantId AND bs.bidDate BETWEEN :from AND :to AND bs.marketType = :marketType")
    List<BidSubmission> findByPlantIdAndBidDateBetweenAndMarketTypeWithBids(UUID plantId, LocalDate from, LocalDate to, MarketType marketType);

    List<BidSubmission> findByBidDateAndMarketType(LocalDate bidDate, MarketType marketType);

    @Query("SELECT bs FROM BidSubmission bs LEFT JOIN FETCH bs.hourlyBids LEFT JOIN FETCH bs.plant WHERE bs.bidDate = :bidDate AND bs.marketType = :marketType AND bs.status <> :status")
    List<BidSubmission> findByBidDateAndMarketTypeAndStatusNot(LocalDate bidDate, MarketType marketType, BidSubmissionStatus status);

    @Query("SELECT bs FROM BidSubmission bs LEFT JOIN FETCH bs.hourlyBids WHERE bs.bidDate = :bidDate AND bs.marketType = :marketType")
    List<BidSubmission> findByBidDateAndMarketTypeWithBids(LocalDate bidDate, MarketType marketType);

    void deleteByBidDateAndMarketType(LocalDate bidDate, MarketType marketType);
}
