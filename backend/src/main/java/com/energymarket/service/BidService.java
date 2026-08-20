package com.energymarket.service;

import com.energymarket.dto.request.SubmitBidRequest;
import com.energymarket.dto.response.BidSubmissionResponse;
import com.energymarket.exception.BidWindowClosedException;
import com.energymarket.exception.InsufficientCapacityException;
import com.energymarket.exception.ResourceNotFoundException;
import com.energymarket.model.*;
import com.energymarket.repository.BidSubmissionRepository;
import com.energymarket.repository.UserRepository;
import com.energymarket.util.TimeService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BidService {

    private final BidSubmissionRepository bidSubmissionRepository;
    private final DemandScheduleService demandScheduleService;
    private final PlantService plantService;
    private final UserRepository userRepository;
    private final TimeService timeService;

    @Transactional
    public BidSubmissionResponse submitBids(UUID plantId, SubmitBidRequest request, UUID userId) {
        PowerPlant plant = plantService.findPlant(plantId);
        if (!plant.isActive()) {
            throw new IllegalArgumentException("Plant is disabled and cannot submit bids");
        }
        if (plant.isSuspendedOn(request.getBidDate())) {
            throw new IllegalArgumentException("Plant is suspended on " + request.getBidDate() + " and cannot submit bids");
        }

        MarketType marketType = request.getMarketType() != null ? request.getMarketType() : MarketType.ENERGY;
        DemandSchedule schedule = demandScheduleService.requirePublishedSchedule(request.getBidDate(), marketType);

        boolean windowOpen = timeService.isPlatformBidWindowOpen(request.getBidDate(), schedule.getPublishedAt());
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        validateSlots(request, plant, marketType, schedule.getScheduleDate());

        BidSubmission submission = bidSubmissionRepository
                .findByPlantIdAndBidDateAndMarketType(plantId, request.getBidDate(), marketType)
                .orElse(null);

        if (submission == null) {
            submission = BidSubmission.builder()
                    .plant(plant)
                    .bidDate(request.getBidDate())
                    .submittedBy(user)
                    .marketType(marketType)
                    .build();
        }

        submission.setSubmittedAt(timeService.now());
        submission.setStatus(windowOpen ? BidSubmissionStatus.SUBMITTED : BidSubmissionStatus.LATE);
        submission.getHourlyBids().clear();
        // Flush orphan-removal DELETEs before adding new HourlyBid rows.
        // Hibernate's default action queue runs EntityInsertAction before EntityDeleteAction,
        // so without this flush the new INSERTs fire first and violate the unique constraint.
        if (submission.getId() != null) {
            bidSubmissionRepository.saveAndFlush(submission);
        }

        for (SubmitBidRequest.HourlyBidSlotRequest slot : request.getSlots()) {
            HourlyBid bid = HourlyBid.builder()
                    .submission(submission)
                    .period((short) slot.getPeriod())
                    .isBidding(slot.isBidding())
                    .reasonCode(slot.isBidding() ? null : slot.getReasonCode())
                    .bidCapacityMW(slot.isBidding() ? slot.getBidCapacityMW() : null)
                    .bidRatePerKwh(slot.isBidding() ? slot.getBidRatePerKwh() : null)
                    .build();
            submission.getHourlyBids().add(bid);
        }

        if (!windowOpen) {
            bidSubmissionRepository.save(submission);
            throw new BidWindowClosedException("Bid window is closed; submission marked as LATE");
        }

        return toResponse(bidSubmissionRepository.save(submission));
    }

    private void validateSlots(SubmitBidRequest request, PowerPlant plant, MarketType marketType, LocalDate scheduleDate) {
        if (request.getSlots().size() != 24) {
            throw new IllegalArgumentException("All 24 periods must be included");
        }

        Set<Integer> periods = request.getSlots().stream()
                .map(SubmitBidRequest.HourlyBidSlotRequest::getPeriod)
                .collect(Collectors.toSet());
        if (periods.size() != 24 || periods.stream().anyMatch(p -> p < 1 || p > 24)) {
            throw new IllegalArgumentException("Periods must be unique values from 1 to 24");
        }

        if (!request.getBidDate().equals(scheduleDate)) {
            throw new IllegalArgumentException("Bid date must match the published schedule date");
        }

        BigDecimal maxCapacity = marketType == MarketType.ANCILLARY
                ? plant.getCommittedCapacityMW()
                : plant.getNonCommittedCapacityMW();

        for (SubmitBidRequest.HourlyBidSlotRequest slot : request.getSlots()) {
            if (slot.isBidding()) {
                if (!plant.isHourAllowed(slot.getPeriod())) {
                    throw new IllegalArgumentException("Plant is not permitted to bid in period " + slot.getPeriod());
                }
                if (slot.getBidCapacityMW() == null || slot.getBidRatePerKwh() == null) {
                    throw new IllegalArgumentException("Capacity and rate required when bidding");
                }
                if (slot.getBidRatePerKwh().compareTo(BigDecimal.ZERO) <= 0) {
                    throw new IllegalArgumentException("Bid rate must be greater than zero");
                }
                if (plant.getMinBidPercent() != null) {
                    BigDecimal minRate = plant.getAvgEnergyCostPerKwh().multiply(
                            BigDecimal.ONE.add(plant.getMinBidPercent().divide(BigDecimal.valueOf(100))));
                    if (slot.getBidRatePerKwh().compareTo(minRate) < 0) {
                        throw new IllegalArgumentException("Bid rate for period " + slot.getPeriod()
                                + " is below the plant's minimum allowed rate of " + minRate);
                    }
                }
                if (plant.getMaxBidPercent() != null) {
                    BigDecimal maxRate = plant.getAvgEnergyCostPerKwh().multiply(
                            BigDecimal.ONE.add(plant.getMaxBidPercent().divide(BigDecimal.valueOf(100))));
                    if (slot.getBidRatePerKwh().compareTo(maxRate) > 0) {
                        throw new IllegalArgumentException("Bid rate for period " + slot.getPeriod()
                                + " exceeds the plant's maximum allowed rate of " + maxRate);
                    }
                }
                if (slot.getBidCapacityMW().compareTo(maxCapacity) > 0) {
                    throw new InsufficientCapacityException(
                            "Bid capacity exceeds allowed capacity for period " + slot.getPeriod());
                }
            } else {
                if (slot.getReasonCode() == null) {
                    throw new IllegalArgumentException("Reason code required when not bidding for period " + slot.getPeriod());
                }
                if (slot.getBidCapacityMW() != null || slot.getBidRatePerKwh() != null) {
                    throw new IllegalArgumentException("Capacity and rate must be null when not bidding");
                }
            }
        }
    }

    public BidSubmissionResponse getBid(UUID plantId, LocalDate date, MarketType marketType) {
        return bidSubmissionRepository.findByPlantIdAndBidDateAndMarketTypeWithBids(plantId, date, marketType)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Bid not found"));
    }

    public List<BidSubmissionResponse> getAllBids(LocalDate date, MarketType marketType) {
        return bidSubmissionRepository.findByBidDateAndMarketTypeWithBids(date, marketType)
                .stream().map(this::toResponse).toList();
    }

    /** Used by simulation engine — bypasses bid window and D+1 validation. */
    @Transactional
    public void saveSimulationBids(PowerPlant plant, LocalDate bidDate, List<com.energymarket.simulation.GeneratedBidSlot> slots,
                                 User submittedBy, MarketType marketType) {
        BidSubmission submission = bidSubmissionRepository
                .findByPlantIdAndBidDateAndMarketType(plant.getId(), bidDate, marketType)
                .orElse(null);

        if (submission == null) {
            submission = BidSubmission.builder()
                    .plant(plant)
                    .bidDate(bidDate)
                    .submittedBy(submittedBy)
                    .marketType(marketType)
                    .status(BidSubmissionStatus.SUBMITTED)
                    .build();
        }

        submission.setSubmittedAt(timeService.now());
        submission.setStatus(BidSubmissionStatus.SUBMITTED);
        submission.getHourlyBids().clear();

        for (var slot : slots) {
            HourlyBid bid = HourlyBid.builder()
                    .submission(submission)
                    .period((short) slot.period())
                    .isBidding(slot.isBidding())
                    .bidCapacityMW(slot.bidCapacityMW())
                    .bidRatePerKwh(slot.bidRatePerKwh())
                    .build();
            submission.getHourlyBids().add(bid);
        }
        bidSubmissionRepository.save(submission);
    }

    public BidSubmissionResponse toResponse(BidSubmission submission) {
        return BidSubmissionResponse.builder()
                .id(submission.getId())
                .plantId(submission.getPlant().getId())
                .plantName(submission.getPlant().getName())
                .bidDate(submission.getBidDate())
                .submittedAt(submission.getSubmittedAt())
                .status(submission.getStatus())
                .marketType(submission.getMarketType())
                .hourlyBids(submission.getHourlyBids().stream().map(b -> BidSubmissionResponse.HourlyBidResponse.builder()
                        .period(b.getPeriod())
                        .isBidding(b.isBidding())
                        .reasonCode(b.getReasonCode())
                        .bidCapacityMW(b.getBidCapacityMW())
                        .bidRatePerKwh(b.getBidRatePerKwh())
                        .build()).toList())
                .build();
    }
}
