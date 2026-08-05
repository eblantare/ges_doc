// backend/src/main/java/com/app/document/controller/UserController.java

package com.app.document.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import com.app.document.dto.ApiResponse;
import com.app.document.dto.ChangePasswordRequest;
import com.app.document.dto.UserDTO;
import com.app.document.dto.UserCreateDTO;
import com.app.document.dto.UserUpdateDTO;
import com.app.document.model.Role;
import com.app.document.model.User;
import com.app.document.repository.UserRepository;
import com.app.document.service.UserService;
import com.app.document.service.RoleService;
import com.app.document.exception.ResourceNotFoundException;
import javax.validation.Valid;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final UserRepository userRepository;
    private final RoleService roleService;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<UserDTO>>> getAllUsers() {
        List<UserDTO> users = userService.getAllUsers();
        return ResponseEntity.ok(ApiResponse.success(users, "Utilisateurs récupérés avec succès"));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserDTO>> getUserById(@PathVariable Long id) {
        UserDTO user = userService.getUserById(id);
        return ResponseEntity.ok(ApiResponse.success(user, "Utilisateur trouvé"));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserDTO>> getCurrentUser(@AuthenticationPrincipal UserDetails userDetails) {
        if (userDetails == null) {
            return ResponseEntity.status(401).body(ApiResponse.error("Non authentifié", 401));
        }
        User user = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        UserDTO userDTO = userService.getUserById(user.getId());
        return ResponseEntity.ok(ApiResponse.success(userDTO, "Profil récupéré"));
    }

    // 🔥 Nouvel endpoint pour vérifier la disponibilité du username
    @GetMapping("/check-username")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Boolean>>> checkUsernameAvailability(
            @RequestParam String username) {
        try {
            boolean exists = userRepository.existsByUsername(username);
            Map<String, Boolean> data = new HashMap<>();
            data.put("available", !exists);
            return ResponseEntity.ok(ApiResponse.success(data, exists ? "Nom d'utilisateur déjà pris" : "Nom d'utilisateur disponible"));
        } catch (Exception e) {
            log.error("Erreur lors de la vérification du username", e);
            Map<String, Boolean> data = new HashMap<>();
            data.put("available", false);
            return ResponseEntity.badRequest().body(ApiResponse.error("Erreur lors de la vérification", 400));
        }
    }

    // 🔥 Nouvel endpoint pour vérifier la disponibilité de l'email
    @GetMapping("/check-email")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Boolean>>> checkEmailAvailability(
            @RequestParam String email) {
        try {
            boolean exists = userRepository.existsByEmail(email);
            Map<String, Boolean> data = new HashMap<>();
            data.put("available", !exists);
            return ResponseEntity.ok(ApiResponse.success(data, exists ? "Email déjà utilisé" : "Email disponible"));
        } catch (Exception e) {
            log.error("Erreur lors de la vérification de l'email", e);
            Map<String, Boolean> data = new HashMap<>();
            data.put("available", false);
            return ResponseEntity.badRequest().body(ApiResponse.error("Erreur lors de la vérification", 400));
        }
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserDTO>> createUser(
            @Valid @RequestBody UserCreateDTO userDTO,
            @AuthenticationPrincipal UserDetails userDetails) {

        log.info("📥 Création utilisateur - menuIds reçus: {}", userDTO.getMenuIds());

        if (userDetails == null) {
            return ResponseEntity.status(401).body(ApiResponse.error("Non authentifié", 401));
        }

        User createdBy = userRepository.findByUsername(userDetails.getUsername())
                .orElseThrow(() -> new RuntimeException("Utilisateur créateur non trouvé"));

        User user = userService.createUser(userDTO, createdBy);
        UserDTO response = userService.getUserById(user.getId());

        return ResponseEntity.ok(ApiResponse.success(response, "Utilisateur créé avec succès"));
    }

    // Dans la méthode updateUser
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserDTO>> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserUpdateDTO userDTO,
            @AuthenticationPrincipal UserDetails userDetails) {

        log.info("🟡 Mise à jour utilisateur {} - menuIds reçus: {}", id, userDTO.getMenuIds());

        if (userDetails == null) {
            return ResponseEntity.status(401).body(ApiResponse.error("Non authentifié", 401));
        }

        User updatedBy = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        User user = userService.updateUser(id, userDTO, updatedBy);
        UserDTO response = userService.getUserById(user.getId());

        return ResponseEntity.ok(ApiResponse.success(response, "Utilisateur modifié avec succès"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteUser(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {

        if (userDetails == null) {
            return ResponseEntity.status(401).body(ApiResponse.error("Non authentifié", 401));
        }

        User deletedBy = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();
        userService.deleteUser(id, deletedBy);

        return ResponseEntity.ok(ApiResponse.success(null, "Utilisateur désactivé avec succès"));
    }

    @DeleteMapping("/{id}/permanent")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteUserPermanently(@PathVariable Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        user.setActif(false);
        userRepository.save(user);

        return ResponseEntity.ok(ApiResponse.success(null, "Utilisateur désactivé avec succès"));
    }

    @PatchMapping("/{id}/deactivate")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deactivateUser(@PathVariable Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        user.setActif(false);
        userRepository.save(user);

        return ResponseEntity.ok(ApiResponse.success(null, "Utilisateur désactivé"));
    }

    @PatchMapping("/{id}/reactivate")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserDTO>> reactivateUser(@PathVariable Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        user.setActif(true);
        User saved = userRepository.save(user);
        UserDTO response = userService.getUserById(saved.getId());

        return ResponseEntity.ok(ApiResponse.success(response, "Utilisateur réactivé"));
    }

    @PostMapping("/{id}/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @PathVariable Long id,
            @Valid @RequestBody ChangePasswordRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {

        if (userDetails == null) {
            return ResponseEntity.status(401).body(ApiResponse.error("Non authentifié", 401));
        }

        User currentUser = userRepository.findByUsername(userDetails.getUsername()).orElseThrow();

        if (!request.getNouveauMotDePasse().equals(request.getConfirmationMotDePasse())) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Les mots de passe ne correspondent pas", 400));
        }

        userService.changePassword(id, request.getAncienMotDePasse(), request.getNouveauMotDePasse(), currentUser);

        return ResponseEntity.ok(ApiResponse.success(null, "Mot de passe changé avec succès"));
    }

    @GetMapping("/me/hierarchie")
    public ResponseEntity<ApiResponse<List<UserDTO>>> getMyHierarchie(
            @AuthenticationPrincipal UserDetails userDetails) {

        if (userDetails == null) {
            return ResponseEntity.status(401).body(ApiResponse.error("Non authentifié", 401));
        }

        List<UserDTO> hierarchie = userService.getHierarchie(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(hierarchie, "Hiérarchie récupérée"));
    }

    @GetMapping("/roles")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<Role>>> getAllRoles() {
        List<Role> roles = roleService.getAllRoles();
        return ResponseEntity.ok(ApiResponse.success(roles, "Rôles récupérés"));
    }
}