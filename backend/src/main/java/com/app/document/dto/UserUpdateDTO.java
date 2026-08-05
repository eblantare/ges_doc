package com.app.document.dto;

import lombok.Data;
import javax.validation.constraints.*;

import java.util.List;
import java.util.Set;

@Data
public class UserUpdateDTO {
    private String password;
    private String username;
    @NotBlank(message = "Le nom est obligatoire")
    private String nom;

    @NotBlank(message = "Le prénom est obligatoire")
    private String prenom;

    @NotBlank(message = "L'email est obligatoire")
    @Email(message = "L'email doit être valide")
    private String email;
    private String telephone;           // 🔥 AJOUTÉ
    private String matricule;           // 🔥 AJOUTÉ
    private String fonction;            // 🔥 AJOUTÉ
    private String grade;               // 🔥 AJOUTÉ
    private Integer niveauHierarchique = 0;
    private Long superieurId;
    private Set<String> roles;
    private boolean actif = true;  // ✅ boolean avec valeur par défaut
    private List<String> menuIds;
}