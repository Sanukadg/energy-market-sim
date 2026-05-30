package com.energymarket.dto.response;

import com.energymarket.model.UserRole;
import lombok.Builder;
import lombok.Data;

import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class UserResponse {
    private UUID id;
    private String username;
    private UserRole role;
    private UUID plantId;
    private String plantName;
    private Instant createdAt;
}
