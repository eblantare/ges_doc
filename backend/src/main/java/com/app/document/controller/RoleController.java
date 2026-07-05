package com.app.document.controller;

import com.app.document.dto.ApiResponse;
import com.app.document.dto.RoleWithUserCountDTO;
import com.app.document.model.Role;
import com.app.document.model.User;
import com.app.document.repository.RoleRepository;
import com.app.document.repository.UserRepository;
import com.app.document.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/roles")
@RequiredArgsConstructor
@Slf4j
public class RoleController {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<RoleWithUserCountDTO>>> getAllRoles() {
        List<Role> roles = roleRepository.findAll();

        // ✅ Convertir en DTO avec le nombre d'utilisateurs
        List<RoleWithUserCountDTO> result = roles.stream()
                .map(role -> {
                    long userCount = userRepository.countByRolesContains(role);
                    return new RoleWithUserCountDTO(role, userCount);
                })
                .collect(Collectors.toList());

        return ResponseEntity.ok(ApiResponse.success(result, "Rôles récupérés avec succès"));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Role>> getRoleById(@PathVariable Long id) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Rôle non trouvé avec l'ID: " + id));
        return ResponseEntity.ok(ApiResponse.success(role, "Rôle trouvé"));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Role>> createRole(@RequestBody Role role) {
        if (role.getName() == null || role.getName().isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Le nom du rôle est obligatoire", 400));
        }

        if (roleRepository.findByName(role.getName()).isPresent()) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Un rôle avec le nom '" + role.getName() + "' existe déjà", 400));
        }

        Role savedRole = roleRepository.save(role);
        log.info("Rôle créé: {}", savedRole.getName());
        return ResponseEntity.ok(ApiResponse.success(savedRole, "Rôle créé avec succès"));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Role>> updateRole(@PathVariable Long id, @RequestBody Role role) {
        Role existingRole = roleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Rôle non trouvé avec l'ID: " + id));

        if (existingRole.getName().equals("ROLE_ADMIN") ||
                existingRole.getName().equals("ROLE_CHEF") ||
                existingRole.getName().equals("ROLE_DIRECTEUR")) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Le rôle '" + existingRole.getName() + "' est un rôle système et ne peut pas être modifié", 400));
        }

        existingRole.setDescription(role.getDescription());
        Role updatedRole = roleRepository.save(existingRole);
        log.info("Rôle mis à jour: {}", updatedRole.getName());
        return ResponseEntity.ok(ApiResponse.success(updatedRole, "Rôle modifié avec succès"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteRole(@PathVariable Long id) {
        Role role = roleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Rôle non trouvé avec l'ID: " + id));

        if (role.getName().equals("ROLE_ADMIN") ||
                role.getName().equals("ROLE_CHEF") ||
                role.getName().equals("ROLE_DIRECTEUR")) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Le rôle '" + role.getName() + "' est un rôle système et ne peut pas être supprimé", 400));
        }

        long userCount = userRepository.countByRolesContains(role);
        if (userCount > 0) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error(
                            "Le rôle '" + role.getName() + "' est associé à " + userCount +
                                    " utilisateur(s). Veuillez d'abord retirer ce rôle des utilisateurs concernés.",
                            400
                    ));
        }

        roleRepository.deleteById(id);
        log.info("Rôle supprimé: {}", role.getName());
        return ResponseEntity.ok(ApiResponse.success(null, "Rôle '" + role.getName() + "' supprimé avec succès"));
    }
}