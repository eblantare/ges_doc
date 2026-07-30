package com.app.document.model;

import javax.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import com.fasterxml.jackson.annotation.JsonFormat;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "conges")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Conge {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String ministere;

    @Column(nullable = false)
    private String direction;

    @Column(nullable = false)
    private String service;

    @Column(nullable = false)
    private String nom;

    @Column(nullable = false)
    private String prenom;

    @Column(nullable = false)
    private String matricule;

    @Column(nullable = false)
    private String grade;

    @Column(nullable = false)
    private String fonction;

    @Column(nullable = false)
    private String telephone;

    @Column(nullable = false)
    private String nature;

    private String autreNature;

    @Column(nullable = false)
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime dateDebut;

    @Column(nullable = false)
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime dateFin;

    @Column(nullable = false)
    private Integer nombreJours;

    @Column(nullable = false)
    private String adresse;

    @Column(nullable = false)
    private String telephoneAdresse;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String motif;

    @Column(nullable = false)
    private String lieu;

    @Column(nullable = false)
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime dateDemande;

    @Column(nullable = false)
    private String statut = "BROUILLON";

    @Column(columnDefinition = "TEXT")
    private String signatureInteresse;

    @Column(columnDefinition = "TEXT")
    private String signatureChef;

    @Column(columnDefinition = "TEXT")
    private String signatureDirecteur;

    @Column(columnDefinition = "TEXT")
    private String signatureAutorite;

    @Column(columnDefinition = "TEXT")
    private String cachetAutorite;

    private String avisChef;
    private String observationsChef;
    private String nomChef;
    private String avisDirecteur;
    private String nomDirecteur;
    private String decisionAutorite;
    private String dureeAccordee;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime dateDecision;

    private String nomAutorite;

    @CreationTimestamp
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime updatedAt;

    private Long createurId;
    private String nomCreateur;

    @Column(columnDefinition = "TEXT")
    private String piecesJointesJson;

    // Méthodes de conversion pour piecesJointes
    public Map<String, Boolean> getPiecesJointes() {
        if (piecesJointesJson == null || piecesJointesJson.isEmpty()) {
            return new HashMap<>();
        }
        try {
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            return mapper.readValue(piecesJointesJson, Map.class);
        } catch (Exception e) {
            return new HashMap<>();
        }
    }

    public void setPiecesJointes(Map<String, Boolean> pieces) {
        if (pieces == null) {
            this.piecesJointesJson = null;
            return;
        }
        try {
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            this.piecesJointesJson = mapper.writeValueAsString(pieces);
        } catch (Exception e) {
            this.piecesJointesJson = "{}";
        }
    }
}