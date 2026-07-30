package com.app.document.dto;

import lombok.Data;
import javax.validation.constraints.*;
import java.util.Set;

@Data
public class UserCreateDTO {
    private Long id;

    @NotBlank(message = "Le nom d'utilisateur est obligatoire")
    @Size(min = 8, message = "Le nom d'utilisateur doit contenir au moins 8 caractères")
    private String username;

    @NotBlank(message = "Le mot de passe est obligatoire")
    @Pattern(regexp = "^(?=.*[A-Z])(?=.*\\d)(?=.*[!@#$%^&*(),.?\":{}|<>]).{8,}$",
             message = "Le mot de passe doit contenir au moins 8 caractères, une majuscule, un chiffre et un caractère spécial")
    private String password;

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
    private boolean actif;
}