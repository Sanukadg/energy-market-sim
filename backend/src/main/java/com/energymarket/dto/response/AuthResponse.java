package com.energymarket.dto.response;

import com.energymarket.model.UserRole;
import lombok.Builder;
import lombok.Data;

import java.util.UUID;

@Data
@Builder
public class AuthResponse {
    private String token;
    private UserRole role;
    private UUID plantId;
    private String plantName;
}
