// backend/src/main/java/com/app/document/service/MenuService.java

package com.app.document.service;

import com.app.document.model.Menu;
import com.app.document.model.User;
import com.app.document.model.UserMenu;
import com.app.document.repository.MenuRepository;
import com.app.document.repository.UserMenuRepository;
import com.app.document.repository.UserRepository; // 🔥 AJOUT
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
    private final UserRepository userRepository; // 🔥 AJOUT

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
        return userMenuRepository.findMenuIdsByUserId(userId);
    }

    @Transactional
    public void assignMenusToUser(Long userId, List<String> menuIds) {
        log.info("📥 assignMenusToUser - userId: {}, menuIds: {}", userId, menuIds);

        // Supprimer les anciennes associations
        userMenuRepository.deleteByUserId(userId);

        if (menuIds == null || menuIds.isEmpty()) {
            log.info("ℹ️ Aucun menu à assigner pour l'utilisateur {}", userId);
            return;
        }

        // Récupérer l'utilisateur
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé: " + userId));

        // Créer les nouvelles associations
        List<UserMenu> userMenus = new ArrayList<>();
        for (String menuId : menuIds) {
            Menu menu = menuRepository.findByMenuId(menuId)
                    .orElse(null);
            if (menu != null) {
                UserMenu userMenu = new UserMenu();
                userMenu.setUser(user);
                userMenu.setMenu(menu);
                userMenus.add(userMenu);
                log.debug("✅ Menu ajouté: {}", menuId);
            } else {
                log.warn("⚠️ Menu non trouvé: {}", menuId);
            }
        }

        if (!userMenus.isEmpty()) {
            userMenuRepository.saveAll(userMenus);
            log.info("✅ {} menus assignés à l'utilisateur {}", userMenus.size(), userId);
        } else {
            log.warn("⚠️ Aucun menu valide à assigner pour l'utilisateur {}", userId);
        }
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