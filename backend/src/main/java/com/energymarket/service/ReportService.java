package com.energymarket.service;

import com.energymarket.dto.response.BidParticipationReportResponse;
import com.energymarket.dto.response.DailyReportResponse;
import com.energymarket.dto.response.MarketCostComparisonResponse;
import com.energymarket.dto.response.MonthlyReportResponse;
import com.energymarket.dto.response.TrendDataPoint;
import com.energymarket.exception.ResourceNotFoundException;
import com.energymarket.model.BidResult;
import com.energymarket.model.BidSubmission;
import com.energymarket.model.HourlyBid;
import com.energymarket.model.MarketType;
import com.energymarket.model.PowerPlant;
import com.energymarket.repository.BidResultRepository;
import com.energymarket.repository.BidSubmissionRepository;
import lombok.RequiredArgsConstructor;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.StringWriter;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final BidResultRepository bidResultRepository;
    private final BidSubmissionRepository bidSubmissionRepository;
    private final PlantService plantService;

    public DailyReportResponse getDailyReport(UUID plantId, LocalDate date, MarketType marketType) {
        var plant = plantService.findPlant(plantId);
        List<BidResult> results = bidResultRepository
                .findByScheduleDateAndPlantIdAndMarketTypeOrderByPeriodAsc(date, plantId, marketType);

        if (results.isEmpty()) {
            throw new ResourceNotFoundException("No results for plant on date");
        }

        List<DailyReportResponse.DailyReportRow> rows = results.stream()
                .map(this::toDailyRow)
                .toList();

        return DailyReportResponse.builder()
                .plantName(plant.getName())
                .date(date)
                .generationCapacityCostPerDay(plant.getGenerationCapacityCostPerDay())
                .rows(rows)
                .totals(aggregateDaily(rows))
                .build();
    }

    public MonthlyReportResponse getMonthlyReport(UUID plantId, YearMonth month, MarketType marketType) {
        var plant = plantService.findPlant(plantId);
        LocalDate from = month.atDay(1);
        LocalDate to = month.atEndOfMonth();

        List<BidResult> results = bidResultRepository
                .findByPlantIdAndScheduleDateBetweenAndMarketType(plantId, from, to, marketType);

        Map<LocalDate, List<BidResult>> byDate = results.stream()
                .collect(Collectors.groupingBy(BidResult::getScheduleDate, TreeMap::new, Collectors.toList()));

        List<MonthlyReportResponse.MonthlyReportRow> rows = byDate.entrySet().stream()
                .map(e -> aggregateMonthlyDay(e.getKey(), e.getValue()))
                .toList();

        return MonthlyReportResponse.builder()
                .plantName(plant.getName())
                .month(month)
                .rows(rows)
                .totals(aggregateMonthly(rows))
                .build();
    }

    public MonthlyReportResponse getMonthlyReportAllPlants(YearMonth month, MarketType marketType) {
        LocalDate from = month.atDay(1);
        LocalDate to = month.atEndOfMonth();
        List<BidResult> results = bidResultRepository
                .findByScheduleDateBetweenAndMarketTypeOrderByScheduleDateAscPeriodAsc(from, to, marketType);

        Map<String, List<BidResult>> byPlant = results.stream()
                .collect(Collectors.groupingBy(r -> r.getPlant().getName(), TreeMap::new, Collectors.toList()));

        List<MonthlyReportResponse.MonthlyReportRow> rows = byPlant.entrySet().stream()
                .map(e -> aggregateMonthlyPlant(e.getKey(), e.getValue()))
                .toList();

        return MonthlyReportResponse.builder()
                .plantName("All Plants")
                .month(month)
                .rows(rows)
                .totals(aggregateMonthly(rows))
                .build();
    }

    public List<TrendDataPoint> getClearingPriceTrend(LocalDate from, LocalDate to, UUID plantId, MarketType marketType) {
        List<BidResult> results = plantId != null
                ? bidResultRepository.findByPlantIdAndScheduleDateBetweenAndMarketType(plantId, from, to, marketType)
                : bidResultRepository.findByScheduleDateBetweenAndMarketTypeOrderByScheduleDateAscPeriodAsc(from, to, marketType);

        if (plantId != null) {
            return results.stream()
                    .filter(r -> r.getAcceptedCapacityMW().compareTo(BigDecimal.ZERO) > 0)
                    .map(r -> TrendDataPoint.builder()
                            .date(r.getScheduleDate())
                            .period((int) r.getPeriod())
                            .marketClearingPrice(r.getMarketClearingPrice())
                            .plantName(r.getPlant().getName())
                            .build())
                    .toList();
        }

        return results.stream()
                .filter(r -> r.getAcceptedCapacityMW().compareTo(BigDecimal.ZERO) > 0)
                .collect(Collectors.groupingBy(r -> r.getScheduleDate() + "-" + r.getPeriod()))
                .values().stream()
                .map(list -> list.get(0))
                .sorted(Comparator.comparing(BidResult::getScheduleDate).thenComparing(r -> (int) r.getPeriod()))
                .map(r -> TrendDataPoint.builder()
                        .date(r.getScheduleDate())
                        .period((int) r.getPeriod())
                        .marketClearingPrice(r.getMarketClearingPrice())
                        .build())
                .toList();
    }

    /**
     * Compare competitive market settlement (Price2) vs cost-plus counterfactual
     * where each plant is paid its own avg energy cost for dispatched energy.
     */
    public MarketCostComparisonResponse getMarketCostComparison(YearMonth month, MarketType marketType) {
        LocalDate from = month.atDay(1);
        LocalDate to = month.atEndOfMonth();
        List<BidResult> results = bidResultRepository
                .findByScheduleDateBetweenAndMarketTypeOrderByScheduleDateAscPeriodAsc(from, to, marketType);

        if (results.isEmpty()) {
            throw new ResourceNotFoundException("No clearing results for month");
        }

        BigDecimal totalMarketCost = BigDecimal.ZERO;
        BigDecimal totalCounterfactual = BigDecimal.ZERO;
        BigDecimal totalDispatched = BigDecimal.ZERO;
        BigDecimal weightedMcp = BigDecimal.ZERO;
        BigDecimal weightedCost = BigDecimal.ZERO;

        for (BidResult r : results) {
            if (r.getAcceptedCapacityMW().compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }
            BigDecimal mwh = r.getAcceptedCapacityMW();
            totalMarketCost = totalMarketCost.add(r.getPrice2());
            BigDecimal counterfactual = mwh.multiply(r.getPlant().getAvgEnergyCostPerKwh()).multiply(BigDecimal.valueOf(1000));
            totalCounterfactual = totalCounterfactual.add(counterfactual);
            totalDispatched = totalDispatched.add(mwh);
            if (r.getMarketClearingPrice() != null) {
                weightedMcp = weightedMcp.add(r.getMarketClearingPrice().multiply(mwh));
            }
            weightedCost = weightedCost.add(r.getPlant().getAvgEnergyCostPerKwh().multiply(mwh));
        }

        BigDecimal diff = totalMarketCost.subtract(totalCounterfactual);
        BigDecimal savingsPct = totalCounterfactual.compareTo(BigDecimal.ZERO) > 0
                ? diff.negate().multiply(BigDecimal.valueOf(100)).divide(totalCounterfactual, 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        BigDecimal avgMcp = totalDispatched.compareTo(BigDecimal.ZERO) > 0
                ? weightedMcp.divide(totalDispatched, 4, RoundingMode.HALF_UP) : BigDecimal.ZERO;
        BigDecimal avgCost = totalDispatched.compareTo(BigDecimal.ZERO) > 0
                ? weightedCost.divide(totalDispatched, 4, RoundingMode.HALF_UP) : BigDecimal.ZERO;

        int clearingDays = (int) results.stream().map(BidResult::getScheduleDate).distinct().count();

        String summary = savingsPct.compareTo(BigDecimal.ZERO) > 0
                ? "Competitive bidding reduced total system cost by " + savingsPct + "% vs cost-plus baseline."
                : savingsPct.compareTo(BigDecimal.ZERO) < 0
                    ? "Competitive bidding increased total system cost by " + savingsPct.abs() + "% vs cost-plus baseline."
                    : "Market and cost-plus baseline costs are equal for this period.";

        return MarketCostComparisonResponse.builder()
                .month(month)
                .totalMarketCost(totalMarketCost.setScale(2, RoundingMode.HALF_UP))
                .totalCounterfactualCost(totalCounterfactual.setScale(2, RoundingMode.HALF_UP))
                .costDifference(diff.setScale(2, RoundingMode.HALF_UP))
                .savingsPercent(savingsPct)
                .totalDispatchedMwh(totalDispatched.setScale(2, RoundingMode.HALF_UP))
                .avgMarketClearingPrice(avgMcp)
                .avgWeightedEnergyCost(avgCost)
                .clearingDays(clearingDays)
                .summary(summary)
                .build();
    }

    public BidParticipationReportResponse getBidParticipationReport(UUID plantId, LocalDate from, LocalDate to, MarketType marketType) {
        if (from.isAfter(to)) {
            throw new IllegalArgumentException("'from' date must not be after 'to' date");
        }
        PowerPlant plant = plantService.findPlant(plantId);
        int permittedHoursPerDay = plant.getAllowedBidHours().isEmpty() ? 24 : plant.getAllowedBidHours().size();

        List<BidSubmission> submissions = bidSubmissionRepository
                .findByPlantIdAndBidDateBetweenAndMarketTypeWithBids(plantId, from, to, marketType);
        Map<LocalDate, Long> biddedByDate = submissions.stream()
                .collect(Collectors.toMap(BidSubmission::getBidDate, bs -> bs.getHourlyBids().stream()
                        .filter(HourlyBid::isBidding)
                        .filter(b -> plant.isHourAllowed(b.getPeriod()))
                        .count()));

        List<BidResult> results = bidResultRepository
                .findByPlantIdAndScheduleDateBetweenAndMarketType(plantId, from, to, marketType);
        Map<LocalDate, Long> selectedByDate = results.stream()
                .filter(r -> r.getAcceptedCapacityMW() != null && r.getAcceptedCapacityMW().compareTo(BigDecimal.ZERO) > 0)
                .filter(r -> plant.isHourAllowed(r.getPeriod()))
                .collect(Collectors.groupingBy(BidResult::getScheduleDate, Collectors.counting()));

        List<BidParticipationReportResponse.Row> rows = new ArrayList<>();
        for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
            rows.add(BidParticipationReportResponse.Row.builder()
                    .date(d)
                    .permittedHours(permittedHoursPerDay)
                    .biddedHours(biddedByDate.getOrDefault(d, 0L).intValue())
                    .selectedHours(selectedByDate.getOrDefault(d, 0L).intValue())
                    .build());
        }

        int totalPermitted = rows.stream().mapToInt(BidParticipationReportResponse.Row::getPermittedHours).sum();
        int totalBidded = rows.stream().mapToInt(BidParticipationReportResponse.Row::getBiddedHours).sum();
        int totalSelected = rows.stream().mapToInt(BidParticipationReportResponse.Row::getSelectedHours).sum();

        return BidParticipationReportResponse.builder()
                .plantName(plant.getName())
                .from(from)
                .to(to)
                .permittedHoursPerDay(permittedHoursPerDay)
                .rows(rows)
                .totals(BidParticipationReportResponse.Row.builder()
                        .permittedHours(totalPermitted)
                        .biddedHours(totalBidded)
                        .selectedHours(totalSelected)
                        .build())
                .build();
    }

    public String exportDailyCsv(LocalDate date, MarketType marketType) {
        List<BidResult> results = bidResultRepository.findByScheduleDateAndMarketTypeWithPlant(date, marketType);
        if (results.isEmpty()) {
            throw new ResourceNotFoundException("No results to export");
        }

        StringWriter writer = new StringWriter();
        try (CSVPrinter printer = new CSVPrinter(writer, CSVFormat.DEFAULT.builder()
                .setHeader("Date", "Period", "Plant", "AcceptedMW", "AcceptedRate", "MCP", "Price1", "Price2", "Profit1", "Profit2")
                .build())) {
            for (BidResult r : results) {
                printer.printRecord(
                        r.getScheduleDate(), r.getPeriod(), r.getPlant().getName(),
                        r.getAcceptedCapacityMW(), r.getAcceptedRatePerKwh(), r.getMarketClearingPrice(),
                        r.getPrice1(), r.getPrice2(), r.getProfit1(), r.getProfit2());
            }
        } catch (IOException e) {
            throw new RuntimeException("CSV export failed", e);
        }
        return writer.toString();
    }

    private DailyReportResponse.DailyReportRow toDailyRow(BidResult r) {
        return DailyReportResponse.DailyReportRow.builder()
                .period((int) r.getPeriod())
                .acceptedCapacityMW(r.getAcceptedCapacityMW())
                .acceptedRatePerKwh(r.getAcceptedRatePerKwh())
                .marketClearingPrice(r.getMarketClearingPrice())
                .price1(r.getPrice1())
                .price2(r.getPrice2())
                .profit1(r.getProfit1())
                .profit2(r.getProfit2())
                .build();
    }

    private DailyReportResponse.DailyReportRow aggregateDaily(List<DailyReportResponse.DailyReportRow> rows) {
        BigDecimal totalCapacity = sum(rows, DailyReportResponse.DailyReportRow::getAcceptedCapacityMW);
        BigDecimal totalP1 = sum(rows, DailyReportResponse.DailyReportRow::getPrice1);
        BigDecimal totalP2 = sum(rows, DailyReportResponse.DailyReportRow::getPrice2);
        BigDecimal totalPr1 = sum(rows, DailyReportResponse.DailyReportRow::getProfit1);
        BigDecimal totalPr2 = sum(rows, DailyReportResponse.DailyReportRow::getProfit2);

        BigDecimal avgRate = rows.stream()
                .filter(r -> r.getAcceptedCapacityMW() != null && r.getAcceptedCapacityMW().compareTo(BigDecimal.ZERO) > 0)
                .map(DailyReportResponse.DailyReportRow::getAcceptedRatePerKwh)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long rateCount = rows.stream()
                .filter(r -> r.getAcceptedCapacityMW() != null && r.getAcceptedCapacityMW().compareTo(BigDecimal.ZERO) > 0)
                .count();
        if (rateCount > 0) {
            avgRate = avgRate.divide(BigDecimal.valueOf(rateCount), 4, RoundingMode.HALF_UP);
        }

        BigDecimal avgMcp = rows.stream()
                .map(DailyReportResponse.DailyReportRow::getMarketClearingPrice)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        if (!rows.isEmpty()) {
            avgMcp = avgMcp.divide(BigDecimal.valueOf(rows.size()), 4, RoundingMode.HALF_UP);
        }

        return DailyReportResponse.DailyReportRow.builder()
                .acceptedCapacityMW(totalCapacity)
                .acceptedRatePerKwh(avgRate)
                .marketClearingPrice(avgMcp)
                .price1(totalP1)
                .price2(totalP2)
                .profit1(totalPr1)
                .profit2(totalPr2)
                .build();
    }

    private MonthlyReportResponse.MonthlyReportRow aggregateMonthlyDay(LocalDate date, List<BidResult> results) {
        BigDecimal mwh = results.stream().map(BidResult::getAcceptedCapacityMW).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal p1 = results.stream().map(BidResult::getPrice1).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal p2 = results.stream().map(BidResult::getPrice2).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pr1 = results.stream().map(BidResult::getProfit1).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pr2 = results.stream().map(BidResult::getProfit2).reduce(BigDecimal.ZERO, BigDecimal::add);

        return MonthlyReportResponse.MonthlyReportRow.builder()
                .label(date.toString())
                .date(date)
                .acceptedMWh(mwh)
                .dailyPrice1(p1)
                .dailyPrice2(p2)
                .dailyProfit1(pr1)
                .dailyProfit2(pr2)
                .build();
    }

    private MonthlyReportResponse.MonthlyReportRow aggregateMonthlyPlant(String plantName, List<BidResult> results) {
        BigDecimal mwh = results.stream().map(BidResult::getAcceptedCapacityMW).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal p1 = results.stream().map(BidResult::getPrice1).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal p2 = results.stream().map(BidResult::getPrice2).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pr1 = results.stream().map(BidResult::getProfit1).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pr2 = results.stream().map(BidResult::getProfit2).reduce(BigDecimal.ZERO, BigDecimal::add);

        return MonthlyReportResponse.MonthlyReportRow.builder()
                .label(plantName)
                .acceptedMWh(mwh)
                .dailyPrice1(p1)
                .dailyPrice2(p2)
                .dailyProfit1(pr1)
                .dailyProfit2(pr2)
                .build();
    }

    private MonthlyReportResponse.MonthlyReportRow aggregateMonthly(List<MonthlyReportResponse.MonthlyReportRow> rows) {
        return MonthlyReportResponse.MonthlyReportRow.builder()
                .label("TOTAL")
                .acceptedMWh(sumMonthly(rows, MonthlyReportResponse.MonthlyReportRow::getAcceptedMWh))
                .dailyPrice1(sumMonthly(rows, MonthlyReportResponse.MonthlyReportRow::getDailyPrice1))
                .dailyPrice2(sumMonthly(rows, MonthlyReportResponse.MonthlyReportRow::getDailyPrice2))
                .dailyProfit1(sumMonthly(rows, MonthlyReportResponse.MonthlyReportRow::getDailyProfit1))
                .dailyProfit2(sumMonthly(rows, MonthlyReportResponse.MonthlyReportRow::getDailyProfit2))
                .build();
    }

    private BigDecimal sum(List<DailyReportResponse.DailyReportRow> rows,
                           java.util.function.Function<DailyReportResponse.DailyReportRow, BigDecimal> getter) {
        return rows.stream().map(getter).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal sumMonthly(List<MonthlyReportResponse.MonthlyReportRow> rows,
                                  java.util.function.Function<MonthlyReportResponse.MonthlyReportRow, BigDecimal> getter) {
        return rows.stream().map(getter).filter(Objects::nonNull).reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
