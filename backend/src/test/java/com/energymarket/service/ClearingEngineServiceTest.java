package com.energymarket.service;

import com.energymarket.model.*;
import com.energymarket.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ClearingEngineServiceTest {

    @Mock private DemandScheduleRepository scheduleRepository;
    @Mock private BidSubmissionRepository bidSubmissionRepository;
    @Mock private BidResultRepository bidResultRepository;
    @Mock private PlantRepository plantRepository;

    @InjectMocks
    private ClearingEngineService clearingEngineService;

    private LocalDate date;
    private PowerPlant plant1;
    private PowerPlant plant2;

    @BeforeEach
    void setUp() {
        date = LocalDate.of(2026, 5, 31);
        plant1 = PowerPlant.builder().id(UUID.fromString("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1"))
                .name("Plant 1").avgEnergyCostPerKwh(new BigDecimal("35.5")).active(true).build();
        plant2 = PowerPlant.builder().id(UUID.fromString("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa6"))
                .name("Plant 6").avgEnergyCostPerKwh(new BigDecimal("4.5")).active(true).build();
    }

    @Test
    void meritOrder_partialFill_setsMcp() {
        DemandSchedule schedule = buildSchedule(new BigDecimal("450"));
        when(scheduleRepository.findByScheduleDateAndMarketTypeWithSlots(date, MarketType.ENERGY))
                .thenReturn(Optional.of(schedule));

        BidSubmission sub1 = buildSubmission(plant1, List.of(
                hourlyBid((short) 1, new BigDecimal("300"), new BigDecimal("44.5"))));
        BidSubmission sub2 = buildSubmission(plant2, List.of(
                hourlyBid((short) 1, new BigDecimal("210"), new BigDecimal("4.5"))));

        when(bidSubmissionRepository.findByBidDateAndMarketTypeAndStatusNot(date, MarketType.ENERGY, BidSubmissionStatus.LATE))
                .thenReturn(List.of(sub1, sub2));
        when(plantRepository.findByActiveTrue()).thenReturn(List.of(plant1, plant2));
        when(bidResultRepository.save(any())).thenAnswer(i -> i.getArgument(0));

        List<BidResult> results = clearingEngineService.runClearing(date, (short) 1, MarketType.ENERGY);

        Optional<BidResult> p6 = results.stream().filter(r -> r.getPlant().getName().equals("Plant 6")).findFirst();
        Optional<BidResult> p1 = results.stream().filter(r -> r.getPlant().getName().equals("Plant 1")).findFirst();

        assertTrue(p6.isPresent());
        assertTrue(p1.isPresent());
        assertEquals(new BigDecimal("210"), p6.get().getAcceptedCapacityMW());
        assertEquals(new BigDecimal("240"), p1.get().getAcceptedCapacityMW());
        assertEquals(new BigDecimal("44.5"), p1.get().getMarketClearingPrice());
    }

    @Test
    void zeroMarketCapacity_dispatchesNothing() {
        when(scheduleRepository.findByScheduleDateAndMarketTypeWithSlots(date, MarketType.ENERGY))
                .thenReturn(Optional.of(buildSchedule(BigDecimal.ZERO)));
        when(bidSubmissionRepository.findByBidDateAndMarketTypeAndStatusNot(date, MarketType.ENERGY, BidSubmissionStatus.LATE))
                .thenReturn(List.of(buildSubmission(plant1, List.of(
                        hourlyBid((short) 1, new BigDecimal("300"), new BigDecimal("44.5"))))));
        when(plantRepository.findByActiveTrue()).thenReturn(List.of(plant1));
        when(bidResultRepository.save(any())).thenAnswer(i -> i.getArgument(0));

        List<BidResult> results = clearingEngineService.runClearing(date, (short) 1, MarketType.ENERGY);

        assertEquals(1, results.size());
        assertEquals(BigDecimal.ZERO, results.get(0).getAcceptedCapacityMW());
        assertEquals(BigDecimal.ZERO, results.get(0).getMarketClearingPrice());
    }

    private DemandSchedule buildSchedule(BigDecimal marketCapacity) {
        DemandSchedule schedule = DemandSchedule.builder()
                .scheduleDate(date).status(ScheduleStatus.PUBLISHED).marketType(MarketType.ENERGY).build();
        DemandSlot slot = DemandSlot.builder()
                .schedule(schedule).period((short) 1)
                .totalDemandMW(marketCapacity.add(new BigDecimal("900")))
                .committedCapacityMW(new BigDecimal("900"))
                .marketCapacityMW(marketCapacity)
                .build();
        schedule.setHourlySlots(new ArrayList<>(List.of(slot)));
        return schedule;
    }

    private BidSubmission buildSubmission(PowerPlant plant, List<HourlyBid> bids) {
        BidSubmission sub = BidSubmission.builder()
                .plant(plant).bidDate(date).status(BidSubmissionStatus.SUBMITTED)
                .marketType(MarketType.ENERGY).build();
        sub.setHourlyBids(bids);
        bids.forEach(b -> b.setSubmission(sub));
        return sub;
    }

    private HourlyBid hourlyBid(short period, BigDecimal capacity, BigDecimal rate) {
        return HourlyBid.builder().period(period).isBidding(true)
                .bidCapacityMW(capacity).bidRatePerKwh(rate).build();
    }
}
