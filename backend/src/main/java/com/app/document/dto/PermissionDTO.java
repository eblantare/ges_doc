// backend/src/main/java/com/app/document/dto/PermissionDTO.java

package com.app.document.dto;

import lombok.Data;
import java.util.Map;

@Data
public class PermissionDTO {
    // Identification de l'agent
    private String nom;
    private String prenom;
    private String matricule;
    private String fonction;
    private String telephone;

    // Dates et heures
    private String dateDepart;
    private String heureDepart;
    private String dateRetour;
    private String heureReprise;

    // Motif
    private String motif;

    // Pièces justificatives
    private Map<String, Boolean> piecesJustificatives;

    // Lieu et date
    private String lieu;
    private String dateDemande;

    // Signature
    private String signatureDemandeur;

    // Avis du supérieur
    private String avisSuperieur;
    private String observationsSuperieur;
    private String nomSuperieur;
    private String signatureSuperieur;
    private String dateAvis;

    // Décision finale
    private String decisionAutorite;
    private String dureeAccordee;
    private String nomAutorite;
    private String qualiteAutorite;
    private String signatureAutorite;
    private String cachetAutorite;
    private String dateDecision;

    // Statut
    private String statut;
}