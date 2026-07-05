package com.app.document.model;

import lombok.Data;
import javax.persistence.*;
import java.util.Set;

@Entity
@Table(name = "users")
@Data
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(unique = true, nullable = false)
    private String username;
    
    @Column(nullable = false)
    private String password;
    
    private String nom;
    private String prenom;
    private String email;
    // private String matricule;
    
    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
        name = "user_roles",
        joinColumns = @JoinColumn(name = "user_id"),
        inverseJoinColumns = @JoinColumn(name = "role_id")
    )
    private Set<Role> roles;
    
    @Column(name = "hierarchie_niveau")
    private Integer niveauHierarchique; // 1=secrétariat, 2=supérieur, 3=directeur...
    
    @ManyToOne
    @JoinColumn(name = "superieur_id")
    private User superieurHierarchique; // Supérieur direct
    
    private boolean actif = true;
}