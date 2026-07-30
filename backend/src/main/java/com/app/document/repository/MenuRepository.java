// backend/src/main/java/com/app/document/repository/MenuRepository.java

package com.app.document.repository;

import com.app.document.model.Menu;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface MenuRepository extends JpaRepository<Menu, Long> {
    Optional<Menu> findByMenuId(String menuId);

    List<Menu> findByParentIsNullOrderByDisplayOrderAsc();

    @Query("SELECT m FROM Menu m WHERE m.parent.id = :parentId ORDER BY m.displayOrder ASC")
    List<Menu> findByParentId(@Param("parentId") Long parentId);

    @Query("SELECT m FROM Menu m WHERE m.permission IS NULL OR m.permission = ''")
    List<Menu> findPublicMenus();
}
