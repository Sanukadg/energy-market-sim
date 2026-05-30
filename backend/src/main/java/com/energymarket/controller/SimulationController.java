package com.energymarket.controller;

import com.energymarket.dto.request.RunSimulationRequest;
import com.energymarket.dto.response.SimulationDefaultsResponse;
import com.energymarket.dto.response.SimulationRunResponse;
import com.energymarket.service.SimulationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/simulation")
@RequiredArgsConstructor
public class SimulationController {

    private final SimulationService simulationService;

    @GetMapping("/defaults")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public SimulationDefaultsResponse defaults() {
        return simulationService.getDefaults();
    }

    @PostMapping("/defaults/restore")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public SimulationDefaultsResponse restoreDefaults() {
        return simulationService.restoreDefaultFleet();
    }

    @PostMapping("/run")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public SimulationRunResponse run(@Valid @RequestBody RunSimulationRequest request) {
        return simulationService.runSimulation(request);
    }

    @GetMapping
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public List<SimulationRunResponse> list() {
        return simulationService.listRuns();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public SimulationRunResponse get(@PathVariable UUID id) {
        return simulationService.getRun(id);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        simulationService.deleteRun(id);
    }
}
