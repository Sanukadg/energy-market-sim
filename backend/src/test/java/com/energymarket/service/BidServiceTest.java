package com.energymarket.service;

import com.energymarket.config.AppProperties;
import com.energymarket.dto.request.SubmitBidRequest;
import com.energymarket.exception.InsufficientCapacityException;
import com.energymarket.model.*;
import com.energymarket.repository.BidSubmissionRepository;
import com.energymarket.repository.UserRepository;
import com.energymarket.util.TimeService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BidServiceTest {

    @Mock private BidSubmissionRepository bidSubmissionRepository;
    @Mock private DemandScheduleService demandScheduleService;
    @Mock private PlantService plantService;
    @Mock private UserRepository userRepository;

    private BidService bidService;
    private PowerPlant plant;
    private User user;
    private LocalDate tomorrow;

    @BeforeEach
    void setUp() {
        AppProperties appProperties = new AppProperties();
        appProperties.setEnableTimeOverride(true);
        TimeService timeService = new TimeService(appProperties);
        bidService = new BidService(bidSubmissionRepository, demandScheduleService, plantService, userRepository, timeService);

        tomorrow = timeService.today().plusDays(1);

        plant = PowerPlant.builder()
                .id(UUID.randomUUID())
                .name("Test Plant")
                .totalCapacityMW(new BigDecimal("300"))
                .committedCapacityMW(BigDecimal.ZERO)
                .avgEnergyCostPerKwh(new BigDecimal("35.5"))
                .active(true)
                .build();

        user = User.builder().id(UUID.randomUUID()).username("op").role(UserRole.PLANT_OPERATOR).build();
    }

    @Test
    void submitBids_validatesCapacity() {
        when(plantService.findPlant(plant.getId())).thenReturn(plant);
        when(demandScheduleService.requirePublishedSchedule(tomorrow, MarketType.ENERGY))
                .thenReturn(publishedSchedule());
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));

        SubmitBidRequest request = buildRequest(tomorrow, new BigDecimal("500"), new BigDecimal("44"));

        assertThrows(InsufficientCapacityException.class,
                () -> bidService.submitBids(plant.getId(), request, user.getId()));
    }

    @Test
    void submitBids_requires24Periods() {
        when(plantService.findPlant(plant.getId())).thenReturn(plant);
        when(demandScheduleService.requirePublishedSchedule(tomorrow, MarketType.ENERGY))
                .thenReturn(publishedSchedule());
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));

        SubmitBidRequest request = new SubmitBidRequest();
        request.setBidDate(tomorrow);
        request.setSlots(List.of());

        assertThrows(IllegalArgumentException.class,
                () -> bidService.submitBids(plant.getId(), request, user.getId()));
    }

    @Test
    void submitBids_success() {
        when(plantService.findPlant(plant.getId())).thenReturn(plant);
        when(demandScheduleService.requirePublishedSchedule(tomorrow, MarketType.ENERGY))
                .thenReturn(publishedSchedule());
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));
        when(bidSubmissionRepository.findByPlantIdAndBidDateAndMarketType(any(), any(), any()))
                .thenReturn(Optional.empty());
        when(bidSubmissionRepository.save(any())).thenAnswer(i -> {
            BidSubmission s = i.getArgument(0);
            s.setId(UUID.randomUUID());
            return s;
        });

        var response = bidService.submitBids(plant.getId(), buildRequest(tomorrow, new BigDecimal("200"), new BigDecimal("44")), user.getId());
        assertEquals(BidSubmissionStatus.SUBMITTED, response.getStatus());
        assertEquals(24, response.getHourlyBids().size());
    }

    private DemandSchedule publishedSchedule() {
        return DemandSchedule.builder()
                .scheduleDate(tomorrow)
                .status(ScheduleStatus.PUBLISHED)
                .publishedAt(Instant.now())
                .build();
    }

    private SubmitBidRequest buildRequest(LocalDate date, BigDecimal capacity, BigDecimal rate) {
        SubmitBidRequest request = new SubmitBidRequest();
        request.setBidDate(date);
        request.setMarketType(MarketType.ENERGY);
        List<SubmitBidRequest.HourlyBidSlotRequest> slots = new ArrayList<>();
        for (int i = 1; i <= 24; i++) {
            SubmitBidRequest.HourlyBidSlotRequest slot = new SubmitBidRequest.HourlyBidSlotRequest();
            slot.setPeriod(i);
            slot.setBidding(true);
            slot.setBidCapacityMW(capacity);
            slot.setBidRatePerKwh(rate);
            slots.add(slot);
        }
        request.setSlots(slots);
        return request;
    }
}
