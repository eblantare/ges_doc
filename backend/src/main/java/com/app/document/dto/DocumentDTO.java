package com.app.document.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;
import org.springframework.web.multipart.MultipartFile;

@Data
public class DocumentDTO {

    private Long id;

    @NotBlank(message = "Le titre est obligatoire")
    private String titre;

    private String description;

    private String contenu;

    private String categorie;

    private String motCle;

    private String reference;

    // 🔥 AJOUT : Champ pour le statut (etat)
    private String etat;

    private MultipartFile fichier;

    private String signatureElectronique;

    private String cachetAppose;

    private Long approbateurN1Id;

    private Long approbateurN2Id;
}