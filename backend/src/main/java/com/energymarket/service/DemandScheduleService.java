package com.energymarket.service;

import com.energymarket.dto.request.PublishScheduleRequest;
import com.energymarket.dto.response.ScheduleResponse;
import com.energymarket.exception.ResourceNotFoundException;
import com.energymarket.model.*;
import com.energymarket.repository.DemandScheduleRepository;
import com.energymarket.repository.UserRepository;
import com.energymarket.util.TimeService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DemandScheduleService {

    private final DemandScheduleRepository scheduleRepository;
    private final UserRepository userRepository;
    private final TimeService timeService;

    @Transactional
    public ScheduleResponse createSchedule(PublishScheduleRequest request, UUID userId) {
        MarketType marketType = request.getMarketType() != null ? request.getMarketType() : MarketType.ENERGY;

        scheduleRepository.findByScheduleDateAndMarketType(request.getScheduleDate(), marketType)
                .ifPresent(s -> {
                    throw new IllegalArgumentException("Schedule already exists for date and market type");
                });

        User publisher = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        DemandSchedule schedule = DemandSchedule.builder()
                .scheduleDate(request.getScheduleDate())
                .marketType(marketType)
                .status(ScheduleStatus.DRAFT)
                .build();

        BigDecimal committedPerSlot = request.getCommittedCapacityMW();
        for (int i = 0; i < 24; i++) {
            DemandSlot slot = DemandSlot.builder()
                    .schedule(schedule)
                    .period((short) (i + 1))
                    .totalDemandMW(request.getHourlyDemand().get(i))
                    .committedCapacityMW(committedPerSlot)
                    .build();
            schedule.getHourlySlots().add(slot);
        }

        if (request.isPublish()) {
            publishSchedule(schedule, publisher);
        }

        return toResponse(scheduleRepository.save(schedule));
    }

    @Transactional
    public ScheduleResponse publish(LocalDate date, MarketType marketType, UUID userId) {
        DemandSchedule schedule = scheduleRepository.findByScheduleDateAndMarketTypeWithSlots(date, marketType)
                .orElseThrow(() -> new ResourceNotFoundException("Schedule not found"));
        User publisher = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        publishSchedule(schedule, publisher);
        return toResponse(scheduleRepository.save(schedule));
    }

    private void publishSchedule(DemandSchedule schedule, User publisher) {
        schedule.setStatus(ScheduleStatus.PUBLISHED);
        schedule.setPublishedAt(timeService.now());
        schedule.setPublishedBy(publisher);
    }

    public ScheduleResponse getSchedule(LocalDate date, MarketType marketType) {
        return scheduleRepository.findByScheduleDateAndMarketTypeWithSlots(date, marketType)
                .map(this::toResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Schedule not found"));
    }

    public Page<ScheduleResponse> listSchedules(ScheduleStatus status, Pageable pageable) {
        Page<DemandSchedule> page = status != null
                ? scheduleRepository.findByStatus(status, pageable)
                : scheduleRepository.findAll(pageable);
        return page.map(this::toResponse);
    }

    public java.util.Optional<DemandSchedule> findPublishedSchedule(LocalDate date, MarketType marketType) {
        return scheduleRepository.findByScheduleDateAndMarketType(date, marketType)
                .filter(s -> s.getStatus() == ScheduleStatus.PUBLISHED);
    }

    public DemandSchedule requirePublishedSchedule(LocalDate date, MarketType marketType) {
        DemandSchedule schedule = scheduleRepository.findByScheduleDateAndMarketType(date, marketType)
                .orElseThrow(() -> new ResourceNotFoundException("Schedule not found for " + date));
        if (schedule.getStatus() != ScheduleStatus.PUBLISHED) {
            throw new IllegalArgumentException("Schedule is not published");
        }
        return schedule;
    }

    private ScheduleResponse toResponse(DemandSchedule schedule) {
        var slots = schedule.getHourlySlots() != null ? schedule.getHourlySlots() : new ArrayList<DemandSlot>();
        return ScheduleResponse.builder()
                .id(schedule.getId())
                .scheduleDate(schedule.getScheduleDate())
                .status(schedule.getStatus())
                .marketType(schedule.getMarketType())
                .publishedAt(schedule.getPublishedAt())
                .hourlySlots(slots.stream().map(s -> ScheduleResponse.DemandSlotResponse.builder()
                        .period(s.getPeriod())
                        .totalDemandMW(s.getTotalDemandMW())
                        .committedCapacityMW(s.getCommittedCapacityMW())
                        .marketCapacityMW(s.getMarketCapacityMW())
                        .build()).toList())
                .build();
    }
}
