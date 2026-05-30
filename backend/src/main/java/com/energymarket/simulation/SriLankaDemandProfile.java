package com.energymarket.simulation;

import java.math.BigDecimal;
import java.util.List;

/** Spec §7.3 example: 24-hour Sri Lankan system demand (MW). */
public final class SriLankaDemandProfile {

    public static final BigDecimal COMMITTED_CAPACITY_MW = new BigDecimal("900");

    public static final List<BigDecimal> HOURLY_DEMAND = List.of(
            bd(1350), bd(1450), bd(1400), bd(1700), bd(1800), bd(1900),
            bd(1650), bd(1300), bd(1200), bd(1100), bd(1300), bd(1200),
            bd(1250), bd(1500), bd(1700), bd(1900), bd(2150), bd(2100),
            bd(2300), bd(2600), bd(2400), bd(2100), bd(1700), bd(0)
    );

    private SriLankaDemandProfile() {}

    private static BigDecimal bd(double v) {
        return BigDecimal.valueOf(v);
    }
}
