package com.energymarket.controller;

import com.energymarket.dto.request.LoginRequest;
import com.energymarket.dto.request.RegisterPlantRequest;
import com.energymarket.dto.response.AuthResponse;
import com.energymarket.security.UserPrincipal;
import com.energymarket.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return userService.login(request);
    }

    @PostMapping("/register-plant")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public AuthResponse registerPlant(@Valid @RequestBody RegisterPlantRequest request,
                                      @AuthenticationPrincipal UserPrincipal principal) {
        return userService.registerPlant(request, principal.userId());
    }
}
