package com.app.document.repository;

import com.app.document.model.Conge;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CongeRepository extends JpaRepository<Conge, Long> {

    // Méthode simplifiée - recherche uniquement par nom/prénom/matricule
    @Query("SELECT c FROM Conge c WHERE " +
            "(:search IS NULL OR :search = '' OR " +
            "LOWER(c.nom) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(c.prenom) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(c.matricule) LIKE LOWER(CONCAT('%', :search, '%')))")
    List<Conge> searchConges(@Param("search") String search);
}