package com.energymarket.controller;

import com.energymarket.dto.request.CreateUserRequest;
import com.energymarket.dto.response.UserResponse;
import com.energymarket.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public List<UserResponse> list() {
        return userService.listUsers();
    }

    @PostMapping
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public UserResponse create(@Valid @RequestBody CreateUserRequest request) {
        return userService.createUser(request);
    }
}
