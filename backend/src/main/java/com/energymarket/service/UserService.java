package com.energymarket.service;

import com.energymarket.dto.request.CreateUserRequest;
import com.energymarket.dto.request.LoginRequest;
import com.energymarket.dto.request.RegisterPlantRequest;
import com.energymarket.dto.response.AuthResponse;
import com.energymarket.dto.response.UserResponse;
import com.energymarket.exception.ResourceNotFoundException;
import com.energymarket.model.PowerPlant;
import com.energymarket.model.User;
import com.energymarket.model.UserRole;
import com.energymarket.repository.PlantRepository;
import com.energymarket.repository.UserRepository;
import com.energymarket.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PlantRepository plantRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new ResourceNotFoundException("Invalid credentials"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new ResourceNotFoundException("Invalid credentials");
        }

        UUID plantId = user.getPlant() != null ? user.getPlant().getId() : null;
        String plantName = user.getPlant() != null ? user.getPlant().getName() : null;
        String token = jwtService.generateToken(user.getId(), user.getRole().name(), plantId);

        return AuthResponse.builder()
                .token(token)
                .role(user.getRole())
                .plantId(plantId)
                .plantName(plantName)
                .build();
    }

    @Transactional
    public AuthResponse registerPlant(RegisterPlantRequest request, UUID adminId) {
        if (plantRepository.existsByName(request.getPlantName())) {
            throw new IllegalArgumentException("Plant name already exists");
        }
        if (userRepository.existsByUsername(request.getOperatorUsername())) {
            throw new IllegalArgumentException("Username already exists");
        }
        if (request.getCommittedCapacityMW().compareTo(request.getTotalCapacityMW()) > 0) {
            throw new IllegalArgumentException("Committed capacity cannot exceed total capacity");
        }

        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin not found"));

        PowerPlant plant = PowerPlant.builder()
                .name(request.getPlantName())
                .fuelType(request.getFuelType())
                .totalCapacityMW(request.getTotalCapacityMW())
                .committedCapacityMW(request.getCommittedCapacityMW())
                .generationCapacityCostPerDay(request.getGenerationCapacityCostPerDay())
                .avgEnergyCostPerKwh(request.getAvgEnergyCostPerKwh())
                .registeredBy(admin)
                .active(true)
                .build();
        plant = plantRepository.save(plant);

        User operator = User.builder()
                .username(request.getOperatorUsername())
                .passwordHash(passwordEncoder.encode(request.getOperatorPassword()))
                .role(UserRole.PLANT_OPERATOR)
                .plant(plant)
                .build();
        userRepository.save(operator);

        String token = jwtService.generateToken(operator.getId(), operator.getRole().name(), plant.getId());
        return AuthResponse.builder()
                .token(token)
                .role(operator.getRole())
                .plantId(plant.getId())
                .plantName(plant.getName())
                .build();
    }

    public User getUser(UUID id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    public List<UserResponse> listUsers() {
        return userRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional
    public UserResponse createUser(CreateUserRequest request) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new IllegalArgumentException("Username already exists");
        }
        if (request.getRole() == UserRole.PLANT_OPERATOR && request.getPlantId() == null) {
            throw new IllegalArgumentException("Plant ID required for plant operator");
        }
        if (request.getRole() == UserRole.NSO_ADMIN && request.getPlantId() != null) {
            throw new IllegalArgumentException("NSO admin cannot be assigned to a plant");
        }

        PowerPlant plant = null;
        if (request.getPlantId() != null) {
            plant = plantRepository.findById(request.getPlantId())
                    .orElseThrow(() -> new ResourceNotFoundException("Plant not found"));
            if (!plant.isActive()) {
                throw new IllegalArgumentException("Cannot assign user to inactive plant");
            }
        }

        User user = User.builder()
                .username(request.getUsername())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role(request.getRole())
                .plant(plant)
                .build();
        return toResponse(userRepository.save(user));
    }

    private UserResponse toResponse(User user) {
        return UserResponse.builder()
                .id(user.getId())
                .username(user.getUsername())
                .role(user.getRole())
                .plantId(user.getPlant() != null ? user.getPlant().getId() : null)
                .plantName(user.getPlant() != null ? user.getPlant().getName() : null)
                .createdAt(user.getCreatedAt())
                .build();
    }
}
