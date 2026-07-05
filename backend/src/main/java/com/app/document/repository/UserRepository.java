package com.app.document.repository;

import com.app.document.model.Role;
import com.app.document.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);  // ← AJOUTER CETTE LIGNE
    boolean existsByUsername(String username);
    // ✅ Nouvelle méthode pour trouver les utilisateurs avec un rôle spécifique
    @Query("SELECT u FROM User u JOIN u.roles r WHERE r = :role")
    List<User> findByRolesContains(@Param("role") Role role);

    // ✅ Alternative avec le nom du rôle
    @Query("SELECT u FROM User u JOIN u.roles r WHERE r.name = :roleName")
    List<User> findByRoleName(@Param("roleName") String roleName);
    // ✅ Nouvelle méthode pour compter les utilisateurs avec un rôle
    @Query("SELECT COUNT(u) FROM User u JOIN u.roles r WHERE r = :role")
    long countByRolesContains(@Param("role") Role role);

}