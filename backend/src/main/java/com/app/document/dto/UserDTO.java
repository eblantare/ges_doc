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
    private Integer niveauHierarchique;
    private Long superieurId;
    private Set<String> roles;
    private boolean actif;
}