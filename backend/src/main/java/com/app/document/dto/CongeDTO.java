package com.app.document.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.Map;

@Data
public class CongeDTO {
    private Long id;
    private String ministere;
    private String direction;
    private String service;
    private String nom;
    private String prenom;
    private String matricule;
    private String grade;
    private String fonction;
    private String telephone;
    private String nature;
    private String autreNature;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime dateDebut;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime dateFin;

    private Integer nombreJours;
    private String adresse;
    private String telephoneAdresse;
    private String motif;
    private String lieu;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime dateDemande;

    private String statut;
    private String signatureInteresse;
    private String signatureChef;
    private String signatureDirecteur;
    private String signatureAutorite;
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

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime updatedAt;

    private Long createurId;
    private String nomCreateur;
    private Map<String, Boolean> piecesJointes;
}