package com.energymarket.service;

import com.energymarket.dto.request.PublishScheduleRequest;
import com.energymarket.dto.request.RunSimulationRequest;
import com.energymarket.dto.request.SimulationDemandInput;
import com.energymarket.dto.request.SimulationPlantInput;
import com.energymarket.dto.response.SimulationDefaultsResponse;
import com.energymarket.dto.response.SimulationRunResponse;
import com.energymarket.exception.ResourceNotFoundException;
import com.energymarket.model.*;
import com.energymarket.repository.*;
import com.energymarket.simulation.BidStrategyType;
import com.energymarket.simulation.SimulationBidGenerator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class SimulationService {

    private static final UUID ADMIN_ID = UUID.fromString("11111111-1111-1111-1111-111111111111");

    private final SimulationRunRepository simulationRunRepository;
    private final SimulationDailyMetricRepository dailyMetricRepository;
    private final SimulationPlantMetricRepository plantMetricRepository;
    private final DemandScheduleService demandScheduleService;
    private final DemandScheduleRepository scheduleRepository;
    private final BidService bidService;
    private final ClearingEngineService clearingEngineService;
    private final BidSubmissionRepository bidSubmissionRepository;
    private final BidResultRepository bidResultRepository;
    private final PlantRepository plantRepository;
    private final UserRepository userRepository;
    private final SimulationBidGenerator bidGenerator;
    private final SimulationFleetService fleetService;

    @Transactional
    public SimulationRunResponse runSimulation(RunSimulationRequest request) {
        User admin = userRepository.findById(ADMIN_ID)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found"));

        Map<UUID, BidStrategyType> strategyOverrides = new HashMap<>();
        if (request.getPlantStrategies() != null) {
            request.getPlantStrategies().forEach((k, v) -> strategyOverrides.put(UUID.fromString(k), v));
        }

        var resolvedDemand = fleetService.resolveDemand(request.getDemand());
        List<SimulationPlantInput> plantInputs = request.getPlants() != null && !request.getPlants().isEmpty()
                ? request.getPlants()
                : fleetService.getDefaults().getPlants().stream()
                    .map(c -> {
                        SimulationPlantInput p = new SimulationPlantInput();
                        p.setName(c.getName());
                        p.setFuelType(c.getFuelType());
                        p.setTotalCapacityMW(c.getTotalCapacityMW());
                        p.setCommittedCapacityMW(c.getCommittedCapacityMW());
                        p.setAvgEnergyCostPerKwh(c.getAvgEnergyCostPerKwh());
                        p.setAvgBidRatePerKwh(c.getAvgBidRatePerKwh());
                        return p;
                    }).toList();

        List<PowerPlant> plants = fleetService.applyFleet(plantInputs);
        Map<UUID, BidStrategyType> strategies = bidGenerator.resolveStrategies(
                plants, request.getDefaultStrategy(), strategyOverrides);

        Map<String, BidStrategyType> strategiesJson = strategies.entrySet().stream()
                .collect(Collectors.toMap(e -> e.getKey().toString(), Map.Entry::getValue));

        SimulationRun run = SimulationRun.builder()
                .name(request.getName())
                .startDate(request.getStartDate())
                .days(request.getDays())
                .defaultStrategy(request.getDefaultStrategy())
                .plantStrategies(strategiesJson)
                .plantConfig(plantInputs)
                .demandConfig(request.getDemand() != null ? request.getDemand() : toDemandInput(resolvedDemand))
                .status("RUNNING")
                .build();
        run = simulationRunRepository.save(run);

        Map<UUID, PlantAccumulator> plantAccumulators = new HashMap<>();
        for (PowerPlant p : plants) {
            plantAccumulators.put(p.getId(), new PlantAccumulator(p));
        }

        List<SimulationDailyMetric> dailyMetrics = new ArrayList<>();

        for (int d = 0; d < request.getDays(); d++) {
            LocalDate simDate = request.getStartDate().plusDays(d);
            cleanupDay(simDate);

            PublishScheduleRequest scheduleReq = new PublishScheduleRequest();
            scheduleReq.setScheduleDate(simDate);
            scheduleReq.setCommittedCapacityMW(resolvedDemand.committedCapacityMW());
            scheduleReq.setHourlyDemand(resolvedDemand.hourlyDemand());
            scheduleReq.setMarketType(MarketType.ENERGY);
            scheduleReq.setPublish(true);
            demandScheduleService.createSchedule(scheduleReq, admin.getId());

            DemandSchedule schedule = scheduleRepository
                    .findByScheduleDateAndMarketTypeWithSlots(simDate, MarketType.ENERGY)
                    .orElseThrow();

            for (PowerPlant plant : plants) {
                BidStrategyType strategy = strategies.get(plant.getId());
                var slots = bidGenerator.generateDailyBids(plant, strategy, schedule, MarketType.ENERGY);
                bidService.saveSimulationBids(plant, simDate, slots, admin, MarketType.ENERGY);
                plantAccumulators.get(plant.getId()).recordBidRates(slots);
            }

            clearingEngineService.runDailyClearing(simDate, MarketType.ENERGY);
            dailyMetrics.add(buildDailyMetric(run, simDate, plantAccumulators));
        }

        dailyMetricRepository.saveAll(dailyMetrics);

        List<SimulationPlantMetric> plantMetrics = buildPlantMetrics(run, plantAccumulators, strategies);
        plantMetricRepository.saveAll(plantMetrics);

        run.setStatus("COMPLETED");
        run.setCompletedAt(Instant.now());
        simulationRunRepository.save(run);

        log.info("Simulation '{}' completed: {} days, {} plants", request.getName(), request.getDays(), plants.size());
        return toResponse(run, dailyMetrics, plantMetrics, strategies);
    }

    public List<SimulationRunResponse> listRuns() {
        return simulationRunRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(r -> toResponse(r,
                        dailyMetricRepository.findByRunIdOrderBySimDateAsc(r.getId()),
                        plantMetricRepository.findByRunIdWithPlant(r.getId()),
                        parseStrategies(r.getPlantStrategies())))
                .toList();
    }

    public SimulationRunResponse getRun(UUID id) {
        SimulationRun run = simulationRunRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Simulation run not found"));
        return toResponse(run,
                dailyMetricRepository.findByRunIdOrderBySimDateAsc(id),
                plantMetricRepository.findByRunIdWithPlant(id),
                parseStrategies(run.getPlantStrategies()));
    }

    @Transactional
    public void deleteRun(UUID id) {
        if (!simulationRunRepository.existsById(id)) {
            throw new ResourceNotFoundException("Simulation run not found");
        }
        simulationRunRepository.deleteById(id);
        log.info("Deleted simulation run {}", id);
    }

    public SimulationDefaultsResponse getDefaults() {
        return fleetService.getDefaults();
    }

    @Transactional
    public SimulationDefaultsResponse restoreDefaultFleet() {
        fleetService.restoreDefaultFleet();
        return fleetService.getDefaults();
    }

    private SimulationDemandInput toDemandInput(SimulationFleetService.ResolvedDemand d) {
        SimulationDemandInput input = new SimulationDemandInput();
        input.setCommittedCapacityMW(d.committedCapacityMW());
        input.setHourlyDemand(d.hourlyDemand());
        return input;
    }

    private void cleanupDay(LocalDate date) {
        bidResultRepository.deleteByScheduleDateAndMarketType(date, MarketType.ENERGY);
        bidSubmissionRepository.deleteByBidDateAndMarketType(date, MarketType.ENERGY);
        scheduleRepository.findByScheduleDateAndMarketType(date, MarketType.ENERGY)
                .ifPresent(scheduleRepository::delete);
    }

    private SimulationDailyMetric buildDailyMetric(SimulationRun run, LocalDate simDate,
                                                    Map<UUID, PlantAccumulator> accumulators) {
        List<BidResult> results = bidResultRepository
                .findByScheduleDateAndMarketTypeWithPlant(simDate, MarketType.ENERGY);

        List<BigDecimal> mcps = new ArrayList<>();
        Map<Short, BigDecimal> mcpByPeriod = new HashMap<>();
        BigDecimal totalDispatched = BigDecimal.ZERO;
        BigDecimal totalSystemCost = BigDecimal.ZERO;

        for (short p = 1; p <= 24; p++) {
            short period = p;
            BigDecimal periodMcp = results.stream()
                    .filter(r -> r.getPeriod() == period && r.getAcceptedCapacityMW().compareTo(BigDecimal.ZERO) > 0)
                    .map(BidResult::getMarketClearingPrice)
                    .findFirst().orElse(BigDecimal.ZERO);
            mcpByPeriod.put(period, periodMcp);
            if (periodMcp.compareTo(BigDecimal.ZERO) > 0) {
                mcps.add(periodMcp);
            }
        }

        for (BidResult r : results) {
            totalDispatched = totalDispatched.add(r.getAcceptedCapacityMW());
            totalSystemCost = totalSystemCost.add(r.getPrice2() != null ? r.getPrice2() : BigDecimal.ZERO);
            if (r.getAcceptedCapacityMW().compareTo(BigDecimal.ZERO) > 0) {
                PlantAccumulator acc = accumulators.get(r.getPlant().getId());
                if (acc != null) {
                    acc.addResult(r);
                }
            }
        }

        BigDecimal avgMcp = mcps.isEmpty() ? BigDecimal.ZERO
                : mcps.stream().reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(mcps.size()), 4, RoundingMode.HALF_UP);

        // Peak evening demand periods 17–21 (spec profile peaks ~19–20)
        BigDecimal peakMcp = BigDecimal.ZERO;
        for (short p = 17; p <= 21; p++) {
            BigDecimal m = mcpByPeriod.getOrDefault(p, BigDecimal.ZERO);
            if (m.compareTo(peakMcp) > 0) {
                peakMcp = m;
            }
        }

        return SimulationDailyMetric.builder()
                .run(run)
                .simDate(simDate)
                .avgMcp(avgMcp)
                .minMcp(mcps.stream().min(BigDecimal::compareTo).orElse(BigDecimal.ZERO))
                .maxMcp(mcps.stream().max(BigDecimal::compareTo).orElse(BigDecimal.ZERO))
                .peakPeriodMcp(peakMcp)
                .totalDispatchedMwh(totalDispatched)
                .totalSystemCost(totalSystemCost)
                .build();
    }

    private List<SimulationPlantMetric> buildPlantMetrics(SimulationRun run,
                                                           Map<UUID, PlantAccumulator> accumulators,
                                                           Map<UUID, BidStrategyType> strategies) {
        BigDecimal totalMwh = accumulators.values().stream()
                .map(a -> a.acceptedMwh).reduce(BigDecimal.ZERO, BigDecimal::add);

        return accumulators.values().stream().map(acc ->
                SimulationPlantMetric.builder()
                    .run(run)
                    .plant(acc.plant)
                    .totalAcceptedMwh(acc.acceptedMwh)
                    .totalProfit1(acc.profit1)
                    .totalProfit2(acc.profit2)
                    .dispatchHours(acc.dispatchHours)
                    .avgBidRate(acc.avgBidRate())
                    .build()
        ).toList();
    }

    private SimulationRunResponse toResponse(SimulationRun run,
                                                List<SimulationDailyMetric> daily,
                                                List<SimulationPlantMetric> plants,
                                                Map<UUID, BidStrategyType> strategies) {
        BigDecimal totalMwh = daily.stream()
                .map(SimulationDailyMetric::getTotalDispatchedMwh)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal avgMcpOverall = daily.isEmpty() ? BigDecimal.ZERO
                : daily.stream().map(SimulationDailyMetric::getAvgMcp).filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(daily.size()), 4, RoundingMode.HALF_UP);

        BigDecimal avgSystemCost = daily.isEmpty() ? BigDecimal.ZERO
                : daily.stream().map(SimulationDailyMetric::getTotalSystemCost).filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .divide(BigDecimal.valueOf(daily.size()), 2, RoundingMode.HALF_UP);

        String topPlant = plants.stream()
                .max(Comparator.comparing(SimulationPlantMetric::getTotalProfit2))
                .map(m -> m.getPlant().getName())
                .orElse("-");

        BigDecimal totalAllMwh = plants.stream()
                .map(SimulationPlantMetric::getTotalAcceptedMwh)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return SimulationRunResponse.builder()
                .id(run.getId())
                .name(run.getName())
                .startDate(run.getStartDate())
                .days(run.getDays())
                .defaultStrategy(run.getDefaultStrategy())
                .plantStrategies(run.getPlantStrategies())
                .status(run.getStatus())
                .createdAt(run.getCreatedAt())
                .completedAt(run.getCompletedAt())
                .summary(SimulationRunResponse.SimulationSummary.builder()
                        .avgMcpOverall(avgMcpOverall)
                        .avgDailySystemCost(avgSystemCost)
                        .totalDispatchedMwh(totalMwh)
                        .topPerformerByProfit(topPlant)
                        .build())
                .dailyMetrics(daily.stream().map(d -> SimulationRunResponse.DailyMetricResponse.builder()
                        .date(d.getSimDate())
                        .avgMcp(d.getAvgMcp())
                        .minMcp(d.getMinMcp())
                        .maxMcp(d.getMaxMcp())
                        .peakPeriodMcp(d.getPeakPeriodMcp())
                        .totalDispatchedMwh(d.getTotalDispatchedMwh())
                        .totalSystemCost(d.getTotalSystemCost())
                        .build()).toList())
                .plantMetrics(plants.stream().map(p -> {
                    BigDecimal share = totalAllMwh.compareTo(BigDecimal.ZERO) > 0
                            ? p.getTotalAcceptedMwh().divide(totalAllMwh, 4, RoundingMode.HALF_UP)
                            .multiply(BigDecimal.valueOf(100))
                            : BigDecimal.ZERO;
                    return SimulationRunResponse.PlantMetricResponse.builder()
                            .plantId(p.getPlant().getId())
                            .plantName(p.getPlant().getName())
                            .fuelType(p.getPlant().getFuelType().name())
                            .strategyUsed(strategies.get(p.getPlant().getId()))
                            .totalAcceptedMwh(p.getTotalAcceptedMwh())
                            .totalProfit1(p.getTotalProfit1())
                            .totalProfit2(p.getTotalProfit2())
                            .dispatchHours(p.getDispatchHours())
                            .avgBidRate(p.getAvgBidRate())
                            .marketSharePct(share)
                            .build();
                }).toList())
                .build();
    }

    private Map<UUID, BidStrategyType> parseStrategies(Map<String, BidStrategyType> json) {
        if (json == null) return Map.of();
        Map<UUID, BidStrategyType> map = new HashMap<>();
        json.forEach((k, v) -> map.put(UUID.fromString(k), v));
        return map;
    }

    private static class PlantAccumulator {
        final PowerPlant plant;
        BigDecimal acceptedMwh = BigDecimal.ZERO;
        BigDecimal profit1 = BigDecimal.ZERO;
        BigDecimal profit2 = BigDecimal.ZERO;
        short dispatchHours = 0;
        private final List<BigDecimal> bidRates = new ArrayList<>();

        PlantAccumulator(PowerPlant plant) {
            this.plant = plant;
        }

        void addResult(BidResult r) {
            acceptedMwh = acceptedMwh.add(r.getAcceptedCapacityMW());
            profit1 = profit1.add(r.getProfit1() != null ? r.getProfit1() : BigDecimal.ZERO);
            profit2 = profit2.add(r.getProfit2() != null ? r.getProfit2() : BigDecimal.ZERO);
            dispatchHours++;
        }

        void recordBidRates(List<com.energymarket.simulation.GeneratedBidSlot> slots) {
            slots.stream()
                    .filter(s -> s.isBidding() && s.bidRatePerKwh() != null)
                    .map(com.energymarket.simulation.GeneratedBidSlot::bidRatePerKwh)
                    .forEach(bidRates::add);
        }

        BigDecimal avgBidRate() {
            if (bidRates.isEmpty()) return null;
            return bidRates.stream().reduce(BigDecimal.ZERO, BigDecimal::add)
                    .divide(BigDecimal.valueOf(bidRates.size()), 4, RoundingMode.HALF_UP);
        }
    }
}
