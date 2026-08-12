// backend/src/main/java/com/app/document/service/MenuService.java

package com.app.document.service;

import com.app.document.model.Menu;
import com.app.document.model.User;
import com.app.document.model.UserMenu;
import com.app.document.repository.MenuRepository;
import com.app.document.repository.UserMenuRepository;
import com.app.document.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class MenuService {
    private final MenuRepository menuRepository;
    private final UserMenuRepository userMenuRepository;
    private final UserRepository userRepository;

    public List<Menu> getAllMenus() {
        return menuRepository.findByParentIsNullOrderByDisplayOrderAsc();
    }

    public List<Menu> getMenusByUserId(Long userId) {
        List<String> menuIds = userMenuRepository.findMenuIdsByUserId(userId);
        List<Menu> allMenus = menuRepository.findAll();
        return allMenus.stream()
                .filter(menu -> menuIds.contains(menu.getMenuId()))
                .collect(Collectors.toList());
    }

    public List<String> getUserMenuIds(Long userId) {
        List<String> menuIds = userMenuRepository.findMenuIdsByUserId(userId);
        log.info("📥 getUserMenuIds - userId: {}, menuIds: {}", userId, menuIds);
        return menuIds;
    }

    @Transactional
    public void assignMenusToUser(Long userId, List<String> menuIds) {
        log.info("========================================");
        log.info("📥 assignMenusToUser - userId: {}", userId);
        log.info("📥 menuIds reçus: {}", menuIds);
        log.info("========================================");

        // 🔥 Vérifier que l'utilisateur existe
        User user = userRepository.findById(userId)
                .orElseThrow(() -> {
                    log.error("❌ Utilisateur non trouvé: {}", userId);
                    return new RuntimeException("Utilisateur non trouvé: " + userId);
                });

        // 🔥 Supprimer les anciennes associations
        int deletedCount = userMenuRepository.deleteByUserId(userId);
        log.info("🗑️ {} anciennes associations supprimées pour l'utilisateur {}", deletedCount, userId);

        // 🔥 Si aucun menu à assigner
        if (menuIds == null || menuIds.isEmpty()) {
            log.info("ℹ️ Aucun menu à assigner pour l'utilisateur {}", userId);
            return;
        }

        // 🔥 Créer les nouvelles associations
        List<UserMenu> userMenus = new ArrayList<>();
        int foundCount = 0;
        int notFoundCount = 0;

        for (String menuId : menuIds) {
            Menu menu = menuRepository.findByMenuId(menuId).orElse(null);
            if (menu != null) {
                UserMenu userMenu = new UserMenu();
                userMenu.setUser(user);
                userMenu.setMenu(menu);
                userMenus.add(userMenu);
                foundCount++;
                log.debug("✅ Menu trouvé: {}", menuId);
            } else {
                notFoundCount++;
                log.warn("⚠️ Menu non trouvé: {}", menuId);
            }
        }

        log.info("📊 Résumé: {} menus trouvés, {} menus non trouvés", foundCount, notFoundCount);

        if (!userMenus.isEmpty()) {
            userMenuRepository.saveAll(userMenus);
            log.info("✅ {} menus assignés avec succès à l'utilisateur {}", userMenus.size(), userId);
        } else {
            log.warn("⚠️ Aucun menu valide à assigner pour l'utilisateur {}", userId);
        }

        // 🔥 Vérification finale
        List<String> savedMenuIds = userMenuRepository.findMenuIdsByUserId(userId);
        log.info("🔍 Vérification: menus sauvegardés pour l'utilisateur {}: {}", userId, savedMenuIds);
        log.info("========================================");
    }

    public List<Map<String, Object>> getMenuTreeForUser(Long userId) {
        List<String> userMenuIds = userMenuRepository.findMenuIdsByUserId(userId);
        log.info("📥 getMenuTreeForUser - userId: {}, menuIds: {}", userId, userMenuIds);

        List<Menu> rootMenus = menuRepository.findByParentIsNullOrderByDisplayOrderAsc();

        return buildMenuTree(rootMenus, userMenuIds);
    }

    private List<Map<String, Object>> buildMenuTree(List<Menu> menus, List<String> userMenuIds) {
        List<Map<String, Object>> result = new ArrayList<>();

        for (Menu menu : menus) {
            // Vérifier si l'utilisateur a accès à ce menu
            if (!userMenuIds.contains(menu.getMenuId())) {
                continue;
            }

            Map<String, Object> menuMap = new HashMap<>();
            menuMap.put("id", menu.getMenuId());
            menuMap.put("label", menu.getLabel());
            menuMap.put("icon", menu.getIcon());
            menuMap.put("route", menu.getRoute());
            menuMap.put("permission", menu.getPermission());

            // Récupérer les enfants accessibles
            List<Menu> children = menuRepository.findByParentId(menu.getId());
            List<Map<String, Object>> childTree = buildMenuTree(children, userMenuIds);
            if (!childTree.isEmpty()) {
                menuMap.put("children", childTree);
            }

            result.add(menuMap);
        }

        return result;
    }
}