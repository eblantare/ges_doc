// backend/src/main/java/com/app/document/repository/PermissionRepository.java

package com.app.document.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.app.document.model.Permission;
import java.util.List;

@Repository
public interface PermissionRepository extends JpaRepository<Permission, Long> {
    List<Permission> findByStatut(String statut);
    List<Permission> findByNomContainingIgnoreCaseOrPrenomContainingIgnoreCaseOrMatriculeContainingIgnoreCase(
            String nom, String prenom, String matricule
    );
}