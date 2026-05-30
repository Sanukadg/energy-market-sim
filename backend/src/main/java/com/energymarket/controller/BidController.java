package com.energymarket.controller;

import com.energymarket.dto.request.SubmitBidRequest;
import com.energymarket.dto.response.BidSubmissionResponse;
import com.energymarket.exception.ResourceNotFoundException;
import com.energymarket.model.MarketType;
import com.energymarket.security.UserPrincipal;
import com.energymarket.service.BidService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/bids")
@RequiredArgsConstructor
public class BidController {

    private final BidService bidService;

    @PostMapping
    @PreAuthorize("hasRole('PLANT_OPERATOR')")
    public BidSubmissionResponse submit(@Valid @RequestBody SubmitBidRequest request,
                                        @AuthenticationPrincipal UserPrincipal principal) {
        if (principal.plantId() == null) {
            throw new ResourceNotFoundException("No plant associated with user");
        }
        return bidService.submitBids(principal.plantId(), request, principal.userId());
    }

    @GetMapping("/{date}")
    @PreAuthorize("hasRole('PLANT_OPERATOR')")
    public BidSubmissionResponse getOwn(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                        @RequestParam(defaultValue = "ENERGY") MarketType marketType,
                                        @AuthenticationPrincipal UserPrincipal principal) {
        if (principal.plantId() == null) {
            throw new ResourceNotFoundException("No plant associated with user");
        }
        return bidService.getBid(principal.plantId(), date, marketType);
    }

    @GetMapping("/all/{date}")
    @PreAuthorize("hasRole('NSO_ADMIN')")
    public List<BidSubmissionResponse> getAll(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                                              @RequestParam(defaultValue = "ENERGY") MarketType marketType) {
        return bidService.getAllBids(date, marketType);
    }
}
