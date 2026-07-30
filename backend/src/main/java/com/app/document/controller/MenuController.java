// backend/src/main/java/com/app/document/controller/MenuController.java

package com.app.document.controller;

import com.app.document.model.Menu;
import com.app.document.model.User;
import com.app.document.service.MenuService;
import com.app.document.service.UserService; // 🔥 Ajouter cet import
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Slf4j
public class MenuController {
    private final MenuService menuService;
    private final UserService userService; // 🔥 Ajouter UserService

    @GetMapping("/menus")
    public ResponseEntity<Map<String, Object>> getAllMenus() {
        try {
            List<Menu> menus = menuService.getAllMenus();
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", menus);
            response.put("message", "Menus récupérés avec succès");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Erreur lors de la récupération des menus", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @GetMapping("/users/me/menus")
    public ResponseEntity<Map<String, Object>> getMyMenus() {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String username = auth.getName();

            // 🔥 Récupérer l'ID de l'utilisateur
            Long userId = getUserIdFromUsername(username);
            log.info("Récupération des menus pour l'utilisateur: {} (ID: {})", username, userId);

            List<Map<String, Object>> menus = menuService.getMenuTreeForUser(userId);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", menus);
            response.put("message", "Menus récupérés avec succès");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Erreur lors de la récupération des menus", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @GetMapping("/users/{userId}/menus")
    public ResponseEntity<Map<String, Object>> getUserMenus(@PathVariable Long userId) {
        try {
            List<String> menuIds = menuService.getUserMenuIds(userId);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", Map.of("menuIds", menuIds));
            response.put("message", "Menus récupérés avec succès");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Erreur lors de la récupération des menus", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @PostMapping("/users/{userId}/menus")
    public ResponseEntity<Map<String, Object>> assignMenusToUser(
            @PathVariable Long userId,
            @RequestBody Map<String, List<String>> body) {
        try {
            List<String> menuIds = body.get("menuIds");
            log.info("Assignation des menus à l'utilisateur {}: {}", userId, menuIds);
            menuService.assignMenusToUser(userId, menuIds);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Menus assignés avec succès");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("Erreur lors de l'assignation des menus", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    // 🔥 Méthode pour récupérer l'ID utilisateur à partir du nom d'utilisateur
    private Long getUserIdFromUsername(String username) {
        try {
            User user = userService.findByUsername(username);
            return user.getId();
        } catch (Exception e) {
            log.error("Utilisateur non trouvé: {}", username, e);
            return null;
        }
    }
}