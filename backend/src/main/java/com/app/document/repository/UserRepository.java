// backend/src/main/java/com/app/document/repository/UserRepository.java

package com.app.document.repository;

import com.app.document.model.Role;
import com.app.document.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);
    boolean existsByUsername(String username);
    boolean existsByEmail(String email);

    @Query("SELECT u FROM User u JOIN u.roles r WHERE r = :role")
    List<User> findByRolesContains(@Param("role") Role role);

    @Query("SELECT u FROM User u JOIN u.roles r WHERE r.name = :roleName")
    List<User> findByRoleName(@Param("roleName") String roleName);

    @Query("SELECT COUNT(u) FROM User u JOIN u.roles r WHERE r = :role")
    long countByRolesContains(@Param("role") Role role);
    // 🔥 Nécessaire pour le service
    Optional<User> findByNomAndPrenom(String nom, String prenom);

    // 🔥 Fallback si on recherche juste par Nom
    List<User> findByNom(String nom);
}