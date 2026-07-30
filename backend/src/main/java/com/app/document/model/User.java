// backend/src/main/java/com/app/document/model/User.java

package com.app.document.model;

import lombok.Data;
import javax.persistence.*;
import java.util.Set;

@Entity
@Table(name = "users",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = "username"),
                @UniqueConstraint(columnNames = "email")
        })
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

    @Column(name = "matricule", unique = true)
    private String matricule;

    @Column(name = "telephone")
    private String telephone;

    @Column(name = "fonction")
    private String fonction;

    @Column(name = "grade")
    private String grade;

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
            name = "user_roles",
            joinColumns = @JoinColumn(name = "user_id"),
            inverseJoinColumns = @JoinColumn(name = "role_id")
    )
    private Set<Role> roles;

    @Column(name = "hierarchie_niveau")
    private Integer niveauHierarchique;

    @ManyToOne
    @JoinColumn(name = "superieur_id")
    private User superieurHierarchique;

    private boolean actif = true;
}