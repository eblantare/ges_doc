// backend/src/main/java/com/app/document/controller/MenuController.java

package com.app.document.controller;

import com.app.document.model.Menu;
import com.app.document.model.User;
import com.app.document.service.MenuService;
import com.app.document.service.UserService;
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
    private final UserService userService;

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
            log.info("Récupération des menus pour l'utilisateur ID: {}", userId);

            List<String> menuIds = menuService.getUserMenuIds(userId);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);

            Map<String, Object> data = new HashMap<>();
            data.put("menuIds", menuIds != null ? menuIds : List.of());
            response.put("data", data);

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
            log.info("========================================");
            log.info("📤 POST /users/{}/menus", userId);
            log.info("📤 menuIds reçus: {}", menuIds);
            log.info("========================================");

            List<String> safeMenuIds = menuIds != null ? menuIds : List.of();

            // 🔥 Assigner les menus
            menuService.assignMenusToUser(userId, safeMenuIds);

            // 🔥 Récupérer les menus sauvegardés pour vérification
            List<String> savedMenuIds = menuService.getUserMenuIds(userId);
            log.info("✅ Menus sauvegardés pour l'utilisateur {}: {}", userId, savedMenuIds);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Menus assignés avec succès");

            Map<String, Object> data = new HashMap<>();
            data.put("menuIds", savedMenuIds);
            response.put("data", data);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("❌ Erreur lors de l'assignation des menus", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @PutMapping("/users/{userId}/menus")
    public ResponseEntity<Map<String, Object>> assignMenusToUserPut(
            @PathVariable Long userId,
            @RequestBody Map<String, List<String>> body) {
        return assignMenusToUser(userId, body);
    }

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