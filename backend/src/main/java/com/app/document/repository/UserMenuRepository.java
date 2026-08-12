// backend/src/main/java/com/app/document/repository/UserMenuRepository.java

package com.app.document.repository;

import com.app.document.model.UserMenu;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Repository
public interface UserMenuRepository extends JpaRepository<UserMenu, Long> {
    List<UserMenu> findByUserId(Long userId);

    @Modifying
    @Transactional
    @Query("DELETE FROM UserMenu um WHERE um.user.id = :userId")
    int deleteByUserId(@Param("userId") Long userId); // 🔥 Retourne le nombre de lignes supprimées

    @Query("SELECT um.menu.menuId FROM UserMenu um WHERE um.user.id = :userId")
    List<String> findMenuIdsByUserId(@Param("userId") Long userId);

    // 🔥 Vérifier si un menu est assigné à un utilisateur
    @Query("SELECT COUNT(um) > 0 FROM UserMenu um WHERE um.user.id = :userId AND um.menu.menuId = :menuId")
    boolean existsByUserIdAndMenuId(@Param("userId") Long userId, @Param("menuId") String menuId);
}