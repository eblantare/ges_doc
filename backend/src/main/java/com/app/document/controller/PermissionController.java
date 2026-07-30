// backend/src/main/java/com/app/document/controller/PermissionController.java
package com.app.document.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.app.document.dto.ApiResponse;
import com.app.document.dto.PermissionDTO;
import com.app.document.model.Permission;
import com.app.document.service.PermissionService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/permissions")
@RequiredArgsConstructor
public class PermissionController {

    private final PermissionService permissionService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<Permission>>> getAllPermissions(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String statut,
            @RequestParam(required = false) String dateDebut,
            @RequestParam(required = false) String dateFin) {
        List<Permission> permissions = permissionService.getAllPermissions(search, statut, dateDebut, dateFin);
        return ResponseEntity.ok(ApiResponse.success(permissions, "Permissions récupérées avec succès"));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Permission>> getPermissionById(@PathVariable Long id) {
        Permission permission = permissionService.getPermissionById(id);
        return ResponseEntity.ok(ApiResponse.success(permission, "Permission récupérée avec succès"));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Permission>> createPermission(@Valid @RequestBody PermissionDTO dto) {
        Permission permission = permissionService.createPermission(dto);
        return ResponseEntity.ok(ApiResponse.success(permission, "Permission créée avec succès"));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<Permission>> updatePermission(@PathVariable Long id, @Valid @RequestBody PermissionDTO dto) {
        Permission permission = permissionService.updatePermission(id, dto);
        return ResponseEntity.ok(ApiResponse.success(permission, "Permission mise à jour avec succès"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deletePermission(@PathVariable Long id) {
        permissionService.deletePermission(id);
        return ResponseEntity.ok(ApiResponse.success(null, "Permission supprimée avec succès"));
    }

    @PostMapping("/{id}/approuver")
    public ResponseEntity<ApiResponse<Permission>> approuverPermission(
            @PathVariable Long id,
            @RequestBody Map<String, String> request) {
        Permission permission = permissionService.approuverPermission(id, request.get("commentaire"));
        return ResponseEntity.ok(ApiResponse.success(permission, "Permission approuvée avec succès"));
    }

    @PostMapping("/{id}/refuser")
    public ResponseEntity<ApiResponse<Permission>> refuserPermission(
            @PathVariable Long id,
            @RequestBody Map<String, String> request) {
        Permission permission = permissionService.refuserPermission(id, request.get("motif"));
        return ResponseEntity.ok(ApiResponse.success(permission, "Permission refusée"));
    }

    @PostMapping("/{id}/annuler")
    public ResponseEntity<ApiResponse<Permission>> annulerPermission(@PathVariable Long id) {
        Permission permission = permissionService.annulerPermission(id);
        return ResponseEntity.ok(ApiResponse.success(permission, "Permission annulée avec succès"));
    }
}