package com.energymarket.dto.request;

import lombok.Data;

import java.time.LocalDate;
import java.util.List;

/** If dates is null or empty, all suspended dates are cleared. */
@Data
public class UnsuspendPlantRequest {
    private List<LocalDate> dates;
}
