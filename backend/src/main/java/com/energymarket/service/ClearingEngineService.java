package com.energymarket.service;

import com.energymarket.dto.response.ClearingPeriodResponse;
import com.energymarket.dto.response.ClearingResultResponse;
import com.energymarket.exception.ResourceNotFoundException;
import com.energymarket.model.*;
import com.energymarket.repository.BidResultRepository;
import com.energymarket.repository.BidSubmissionRepository;
import com.energymarket.repository.DemandScheduleRepository;
import com.energymarket.repository.PlantRepository;
import com.energymarket.util.ProfitCalculator;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ClearingEngineService {

    private final DemandScheduleRepository scheduleRepository;
    private final BidSubmissionRepository bidSubmissionRepository;
    private final BidResultRepository bidResultRepository;
    private final PlantRepository plantRepository;

    @Transactional
    public List<BidResult> runDailyClearing(LocalDate date, MarketType marketType) {
        DemandSchedule schedule = scheduleRepository.findByScheduleDateAndMarketTypeWithSlots(date, marketType)
                .orElseThrow(() -> new ResourceNotFoundException("Schedule not found"));

        if (schedule.getStatus() != ScheduleStatus.PUBLISHED) {
            throw new IllegalArgumentException("Schedule must be published before clearing");
        }

        bidResultRepository.deleteByScheduleDateAndMarketType(date, marketType);

        List<BidResult> allResults = new ArrayList<>();
        for (short period = 1; period <= 24; period++) {
            allResults.addAll(runClearing(date, period, marketType));
        }

        schedule.setStatus(ScheduleStatus.CLOSED);
        scheduleRepository.save(schedule);

        return allResults;
    }

    @Transactional
    public List<BidResult> runClearing(LocalDate date, short period, MarketType marketType) {
        DemandSchedule schedule = scheduleRepository.findByScheduleDateAndMarketTypeWithSlots(date, marketType)
                .orElseThrow(() -> new ResourceNotFoundException("Schedule not found"));

        DemandSlot slot = schedule.getHourlySlots().stream()
                .filter(s -> s.getPeriod() == period)
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Demand slot not found"));

        BigDecimal marketCapacity = slot.getMarketCapacityMW();
        List<PowerPlant> allPlants = plantRepository.findByActiveTrue();

        List<BidCandidate> candidates = collectCandidates(date, period, marketType);

        candidates.sort(Comparator
                .comparing(BidCandidate::rate)
                .thenComparing(BidCandidate::plantId));

        BigDecimal remaining = marketCapacity;
        BigDecimal mcp = BigDecimal.ZERO;
        Map<UUID, Allocation> allocations = new HashMap<>();

        for (BidCandidate candidate : candidates) {
            if (remaining.compareTo(BigDecimal.ZERO) <= 0) {
                break;
            }
            BigDecimal allocate = candidate.capacity().min(remaining);
            if (allocate.compareTo(BigDecimal.ZERO) > 0) {
                allocations.put(candidate.plantId(), new Allocation(allocate, candidate.rate()));
                mcp = candidate.rate();
                remaining = remaining.subtract(allocate);
            }
        }

        List<BidResult> results = new ArrayList<>();
        for (PowerPlant plant : allPlants) {
            Allocation allocation = allocations.getOrDefault(plant.getId(), new Allocation(BigDecimal.ZERO, BigDecimal.ZERO));
            BigDecimal acceptedCapacity = allocation.capacity();
            BigDecimal acceptedRate = acceptedCapacity.compareTo(BigDecimal.ZERO) > 0 ? allocation.rate() : null;

            BigDecimal p1 = ProfitCalculator.price1(acceptedCapacity, acceptedRate != null ? acceptedRate : BigDecimal.ZERO);
            BigDecimal p2 = ProfitCalculator.price2(acceptedCapacity, mcp);
            BigDecimal cost = ProfitCalculator.energyCost(acceptedCapacity, plant.getAvgEnergyCostPerKwh());

            BidResult result = BidResult.builder()
                    .scheduleDate(date)
                    .period(period)
                    .plant(plant)
                    .marketType(marketType)
                    .acceptedCapacityMW(acceptedCapacity)
                    .acceptedRatePerKwh(acceptedRate)
                    .marketClearingPrice(mcp)
                    .energyCostPerKwh(plant.getAvgEnergyCostPerKwh())
                    .price1(p1)
                    .price2(p2)
                    .profit1(ProfitCalculator.profit(p1, cost))
                    .profit2(ProfitCalculator.profit(p2, cost))
                    .build();
            results.add(bidResultRepository.save(result));
        }

        return results;
    }

    private List<BidCandidate> collectCandidates(LocalDate date, short period, MarketType marketType) {
        List<BidSubmission> submissions = bidSubmissionRepository
                .findByBidDateAndMarketTypeAndStatusNot(date, marketType, BidSubmissionStatus.LATE);

        List<BidCandidate> candidates = new ArrayList<>();
        for (BidSubmission submission : submissions) {
            for (HourlyBid bid : submission.getHourlyBids()) {
                if (bid.getPeriod() == period && bid.isBidding()) {
                    candidates.add(new BidCandidate(
                            submission.getPlant().getId(),
                            bid.getBidCapacityMW(),
                            bid.getBidRatePerKwh()));
                }
            }
        }
        return candidates;
    }

    public ClearingResultResponse getDailyResults(LocalDate date, MarketType marketType) {
        List<BidResult> results = bidResultRepository.findByScheduleDateAndMarketTypeWithPlant(date, marketType);
        if (results.isEmpty()) {
            throw new ResourceNotFoundException("No clearing results for date");
        }

        Map<Short, List<BidResult>> byPeriod = results.stream()
                .collect(Collectors.groupingBy(BidResult::getPeriod, TreeMap::new, Collectors.toList()));

        List<ClearingPeriodResponse> periods = new ArrayList<>();
        for (Map.Entry<Short, List<BidResult>> entry : byPeriod.entrySet()) {
            periods.add(buildPeriodResponse(entry.getKey(), entry.getValue()));
        }

        return ClearingResultResponse.builder()
                .scheduleDate(date)
                .marketType(marketType)
                .periods(periods)
                .build();
    }

    public ClearingPeriodResponse getPeriodResults(LocalDate date, short period, MarketType marketType) {
        List<BidResult> results = bidResultRepository.findByScheduleDateAndMarketTypeAndPeriod(date, marketType, period);
        if (results.isEmpty()) {
            throw new ResourceNotFoundException("No clearing results for period");
        }
        return buildPeriodResponse(period, results);
    }

    private ClearingPeriodResponse buildPeriodResponse(short period, List<BidResult> results) {
        BigDecimal mcp = results.stream()
                .filter(r -> r.getAcceptedCapacityMW().compareTo(BigDecimal.ZERO) > 0)
                .map(BidResult::getMarketClearingPrice)
                .findFirst()
                .orElse(BigDecimal.ZERO);

        BigDecimal marketCapacity = results.stream()
                .map(BidResult::getAcceptedCapacityMW)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<ClearingPeriodResponse.AllocationResponse> allocations = results.stream()
                .filter(r -> r.getAcceptedCapacityMW().compareTo(BigDecimal.ZERO) > 0)
                .map(r -> ClearingPeriodResponse.AllocationResponse.builder()
                        .plantName(r.getPlant().getName())
                        .acceptedCapacityMW(r.getAcceptedCapacityMW())
                        .acceptedRatePerKwh(r.getAcceptedRatePerKwh())
                        .build())
                .toList();

        Set<String> selected = allocations.stream()
                .map(ClearingPeriodResponse.AllocationResponse::getPlantName)
                .collect(Collectors.toSet());

        List<String> nonSelected = results.stream()
                .map(r -> r.getPlant().getName())
                .filter(name -> !selected.contains(name))
                .distinct()
                .toList();

        DemandSchedule schedule = scheduleRepository.findByScheduleDateAndMarketType(
                results.get(0).getScheduleDate(), results.get(0).getMarketType()).orElseThrow();
        BigDecimal slotMarketCapacity = schedule.getHourlySlots().stream()
                .filter(s -> s.getPeriod() == period)
                .map(DemandSlot::getMarketCapacityMW)
                .findFirst()
                .orElse(marketCapacity);

        return ClearingPeriodResponse.builder()
                .period(period)
                .marketCapacityMW(slotMarketCapacity)
                .marketClearingPrice(mcp)
                .totalAllocatedMW(marketCapacity)
                .allocations(allocations)
                .nonSelectedPlants(nonSelected)
                .build();
    }

    private record BidCandidate(UUID plantId, BigDecimal capacity, BigDecimal rate) {}
    private record Allocation(BigDecimal capacity, BigDecimal rate) {}
}
