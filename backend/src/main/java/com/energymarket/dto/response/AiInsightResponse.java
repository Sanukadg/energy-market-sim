package com.energymarket.dto.response;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AiInsightResponse {
    private String content;
    private boolean stub;
}
