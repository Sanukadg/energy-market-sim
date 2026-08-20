package com.energymarket.controller;

import com.energymarket.dto.request.SuspendPlantRequest;
import com.energymarket.dto.request.UnsuspendPlantRequest;
import com.energymarket.dto.request.UpdateBidConstraintsRequest;
import com.energymarket.dto.request.UpdateOwnPlantRequest;
import com.energymarket.dto.request.UpdatePlantRequest;
import com.energymarket.dto.response.PlantResponse;
import com.energymarket.exception.ResourceNotFoundException;
import com.energymarket.security.UserPrincipal;
import com.energymarket.service.PlantService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/plants")
@RequiredArgsConstructor
public class PlantController {

    private final PlantService plantService;

    @GetMapping
    public List<PlantResponse> list() {
        return plantService.listActive();
    }

    @GetMapping("/all")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public List<PlantResponse> listAll() {
        return plantService.listAll();
    }

    @GetMapping("/{id}")
    public PlantResponse get(@PathVariable UUID id) {
        return plantService.get(id);
    }

    @PutMapping("/me")
    @PreAuthorize("hasRole('PLANT_OPERATOR')")
    public PlantResponse updateOwn(@Valid @RequestBody UpdateOwnPlantRequest request,
                                   @AuthenticationPrincipal UserPrincipal principal) {
        if (principal.plantId() == null) {
            throw new ResourceNotFoundException("No plant assigned to user");
        }
        return plantService.updateOwn(principal.plantId(), request);
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('PLANT_OPERATOR')")
    public PlantResponse getOwn(@AuthenticationPrincipal UserPrincipal principal) {
        if (principal.plantId() == null) {
            throw new ResourceNotFoundException("No plant assigned to user");
        }
        return plantService.get(principal.plantId());
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public PlantResponse update(@PathVariable UUID id, @Valid @RequestBody UpdatePlantRequest request) {
        return plantService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public void deactivate(@PathVariable UUID id) {
        plantService.deactivate(id);
    }

    @PatchMapping("/{id}/disable")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public PlantResponse disable(@PathVariable UUID id) {
        return plantService.disable(id);
    }

    @PatchMapping("/{id}/enable")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public PlantResponse enable(@PathVariable UUID id) {
        return plantService.enable(id);
    }

    @PatchMapping("/{id}/suspend")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public PlantResponse suspend(@PathVariable UUID id, @Valid @RequestBody SuspendPlantRequest request) {
        return plantService.suspend(id, request.getDates());
    }

    @PatchMapping("/{id}/unsuspend")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public PlantResponse unsuspend(@PathVariable UUID id, @RequestBody(required = false) UnsuspendPlantRequest request) {
        return plantService.unsuspend(id, request != null ? request.getDates() : null);
    }

    @PatchMapping("/{id}/bid-constraints")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public PlantResponse updateBidConstraints(@PathVariable UUID id, @RequestBody UpdateBidConstraintsRequest request) {
        return plantService.updateBidConstraints(id, request);
    }
}
