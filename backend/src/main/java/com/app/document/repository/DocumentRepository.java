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

    // ==================== RECHERCHES EXISTANTES ====================

    List<Document> findByCreateur(User createur);

    List<Document> findByCreateurAndTitreContaining(User createur, String titre);

    List<Document> findByApprobateurN1AndEtat(User approbateurN1, DocumentEtat etat);

    List<Document> findByApprobateurN2AndEtat(User approbateurN2, DocumentEtat etat);

    Optional<Document> findByProcessInstanceId(String processInstanceId);

    @Query("SELECT d FROM Document d WHERE d.etat = :etat ORDER BY d.dateCreation DESC")
    List<Document> findDocumentsByEtat(@Param("etat") DocumentEtat etat);

    boolean existsByReference(String reference);

    // ==================== NOUVELLES MÉTHODES POUR LE COORDONNATEUR ====================

    /**
     * Récupérer tous les documents par catégorie (sans filtre utilisateur)
     */
    List<Document> findByCategorie(String categorie);

    /**
     * Récupérer tous les documents par état (sans filtre utilisateur)
     */
    List<Document> findByEtat(DocumentEtat etat);

    /**
     * Récupérer tous les documents par titre (sans filtre utilisateur)
     */
    List<Document> findByTitreContaining(String titre);

    /**
     * Récupérer tous les documents par catégorie et état (sans filtre utilisateur)
     */
    List<Document> findByCategorieAndEtat(String categorie, DocumentEtat etat);

    /**
     * Récupérer les documents d'un utilisateur par catégorie
     */
    List<Document> findByCreateurAndCategorie(User createur, String categorie);

    /**
     * Récupérer les documents d'un utilisateur par état
     */
    List<Document> findByCreateurAndEtat(User createur, DocumentEtat etat);

    /**
     * Récupérer les documents d'un utilisateur par catégorie et état
     */
    List<Document> findByCreateurAndCategorieAndEtat(User createur, String categorie, DocumentEtat etat);

    // ==================== MÉTHODES POUR LES ARCHIVES ====================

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