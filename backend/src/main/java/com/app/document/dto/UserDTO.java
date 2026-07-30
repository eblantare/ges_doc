// backend/src/main/java/com/app/document/dto/UserDTO.java

package com.app.document.dto;

import lombok.Data;
import java.util.Set;

@Data
public class UserDTO {
    private Long id;
    private String username;
    private String nom;
    private String prenom;
    private String email;
    private String telephone;           // 🔥 AJOUTÉ
    private String matricule;           // 🔥 AJOUTÉ
    private String fonction;            // 🔥 AJOUTÉ
    private String grade;               // 🔥 AJOUTÉ
    private Integer niveauHierarchique; // 🔥 AJOUTÉ
    private Long superieurId;           // 🔥 AJOUTÉ
    private String superieurNom;        // 🔥 AJOUTÉ (optionnel)
    private Set<String> roles;
    private boolean actif;
}