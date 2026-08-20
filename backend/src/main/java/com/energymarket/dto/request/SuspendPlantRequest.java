package com.energymarket.dto.request;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;

@Data
public class SuspendPlantRequest {
    @NotEmpty
    private List<@NotNull @FutureOrPresent LocalDate> dates;
}
