// backend/src/main/java/com/app/document/model/Permission.java
package com.app.document.model;

import lombok.Data;
import javax.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "permissions")
@Data
public class Permission {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nom;
    private String prenom;
    private String matricule;
    private String fonction;
    private String telephone;
    private String dateDepart;
    private String heureDepart;
    private String dateRetour;
    private String heureReprise;
    private String motif;
    private String lieu;
    private String dateDemande;
    private String statut;

    @Lob
    private String signatureDemandeur;
    private String avisSuperieur;
    private String observationsSuperieur;
    private String nomSuperieur;
    private String signatureSuperieur;
    private String dateAvis;
    private String decisionAutorite;
    private String dureeAccordee;
    private String nomAutorite;
    private String qualiteAutorite;
    private String signatureAutorite;
    private String cachetAutorite;
    private String dateDecision;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}