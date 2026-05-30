package com.energymarket.dto.request;

import com.energymarket.dto.request.SimulationDemandInput;
import com.energymarket.dto.request.SimulationPlantInput;
import com.energymarket.simulation.BidStrategyType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Data
public class RunSimulationRequest {
    @NotBlank
    private String name;

    @NotNull
    private LocalDate startDate;

    @Min(1)
    @Max(365)
    private short days = 30;

    private BidStrategyType defaultStrategy = BidStrategyType.MARGINAL_COST;

    /** Optional per-plant strategy overrides keyed by plant UUID string. */
    private Map<String, BidStrategyType> plantStrategies;

    /** Custom plant fleet; omit to use spec default 10-plant list. */
    private List<SimulationPlantInput> plants;

    /** Custom demand profile; omit to use spec §7.3 default. */
    private SimulationDemandInput demand;
}
