package com.energymarket.util;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ProfitCalculatorTest {

    @Test
    void price1_matchesSpecExample() {
        // 240 MW × 44.50 Rs/kWh × 1000 = 10,680,000
        BigDecimal result = ProfitCalculator.price1(new BigDecimal("240"), new BigDecimal("44.50"));
        assertEquals(new BigDecimal("10680000.00"), result);
    }

    @Test
    void price2_usesMcp() {
        BigDecimal result = ProfitCalculator.price2(new BigDecimal("240"), new BigDecimal("44.50"));
        assertEquals(new BigDecimal("10680000.00"), result);
    }

    @Test
    void profit_calculation() {
        BigDecimal price = ProfitCalculator.price1(new BigDecimal("240"), new BigDecimal("44.50"));
        BigDecimal cost = ProfitCalculator.energyCost(new BigDecimal("240"), new BigDecimal("35.50"));
        BigDecimal profit = ProfitCalculator.profit(price, cost);
        assertEquals(new BigDecimal("2160000.00"), profit);
    }
}
