package com.energymarket.dto.response;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.YearMonth;

@Data
@Builder
public class MarketCostComparisonResponse {
    private YearMonth month;
    /** Total system cost at market clearing prices (Price2). */
    private BigDecimal totalMarketCost;
    /** Counterfactual: pay each plant its own energy cost for dispatched energy. */
    private BigDecimal totalCounterfactualCost;
    /** Market cost minus counterfactual (positive = market costs more). */
    private BigDecimal costDifference;
    /** Percentage change: negative means competition reduced cost vs cost-plus baseline. */
    private BigDecimal savingsPercent;
    private BigDecimal totalDispatchedMwh;
    private BigDecimal avgMarketClearingPrice;
    private BigDecimal avgWeightedEnergyCost;
    private int clearingDays;
    private String summary;
}
