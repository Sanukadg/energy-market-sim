package com.energymarket.security;

import java.util.UUID;

public record UserPrincipal(UUID userId, String role, UUID plantId) {
    public boolean isNsoAdmin() {
        return "NSO_ADMIN".equals(role);
    }

    public boolean isPlantOperator() {
        return "PLANT_OPERATOR".equals(role);
    }
}
