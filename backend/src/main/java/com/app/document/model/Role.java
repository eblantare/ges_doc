package com.app.document.model;

import lombok.Data;
import javax.persistence.*;

@Entity
@Table(name = "roles")
@Data
public class Role {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @Column(unique = true)
    private String name; // ROLE_SECRETAIRE, ROLE_SUPERIEUR, ROLE_DIRECTEUR, ROLE_ARCHIVISTE
    
    private String description;
}