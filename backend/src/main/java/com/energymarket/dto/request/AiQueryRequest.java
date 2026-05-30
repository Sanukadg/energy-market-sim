package com.energymarket.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class AiQueryRequest {
    @NotBlank
    private String message;
}
