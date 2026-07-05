package com.app.document.repository;

import com.app.document.model.Document;
import com.app.document.model.DocumentEtat;
import com.app.document.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface DocumentRepository extends JpaRepository<Document, Long> {
    
    List<Document> findByCreateur(User createur);
    
    List<Document> findByCreateurAndTitreContaining(User createur, String titre);
    
    List<Document> findByApprobateurN1AndEtat(User approbateurN1, DocumentEtat etat);
    
    List<Document> findByApprobateurN2AndEtat(User approbateurN2, DocumentEtat etat);
    
    Optional<Document> findByProcessInstanceId(String processInstanceId);
    
    @Query("SELECT d FROM Document d WHERE d.etat = :etat ORDER BY d.dateCreation DESC")
    List<Document> findDocumentsByEtat(@Param("etat") DocumentEtat etat);
    
    boolean existsByReference(String reference);

    // Ajouter ces méthodes dans DocumentRepository.java


        /**
         * Rechercher des documents archivés par catégorie et créateur
         */
        List<Document> findByEtatAndCategorieAndCreateur(
                DocumentEtat etat,
                String categorie,
                User createur
        );

        /**
         * Rechercher des documents archivés par créateur
         */
        List<Document> findByEtatAndCreateur(
                DocumentEtat etat,
                User createur
        );

}