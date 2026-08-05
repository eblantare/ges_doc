package com.app.document.model;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;
import javax.persistence.*;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "documents")
@Data
@NoArgsConstructor
@AllArgsConstructor
@EntityListeners(AuditingEntityListener.class)
public class Document {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String reference;

    @Column(nullable = false)
    private String titre;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(columnDefinition = "TEXT")
    private String contenu;

    @Enumerated(EnumType.STRING)
    private DocumentEtat etat = DocumentEtat.BROUILLON;

    private String cheminFichierOriginal;
    private String cheminPdf;
    private String cheminScan;

    // 🔥 NOUVEAU CHAMP AJOUTÉ ICI
    private String nomFichier;

    private String typeFichier;
    private Long tailleFichier;

    private String version = "1.0";
    private String motCle;
    private String categorie;

    // === SIGNATURES ===

    @Column(columnDefinition = "TEXT")
    private String signatureChef;

    private LocalDateTime dateSignatureChef;

    @Column(columnDefinition = "TEXT")
    private String commentaireChef;

    @Column(columnDefinition = "TEXT")
    private String signatureDirecteur;

    private LocalDateTime dateSignatureDirecteur;

    @Column(columnDefinition = "TEXT")
    private String commentaireDirecteur;

    @Column(columnDefinition = "TEXT")
    private String signatureElectronique;

    private LocalDateTime dateSignature;

    @Column(columnDefinition = "TEXT")
    private String cachetAppose;  // ✅ MODIFIÉ : TEXT au lieu de VARCHAR

    // === VALIDATION / REJET ===

    private LocalDateTime dateValidation;

    @Column(columnDefinition = "TEXT")
    private String motifRejet;

    private LocalDateTime dateRejet;

    // Workflow Camunda
    @Column(name = "process_instance_id")
    private String processInstanceId;

    @Column(name = "current_task_id")
    private String currentTaskId;

    @Column(name = "current_step")
    private String currentStep;

    // Approbations
    @ManyToOne
    @JoinColumn(name = "createur_id")
    private User createur;

    private LocalDateTime dateCreation;

    @ManyToOne
    @JoinColumn(name = "approbateur_n1_id")
    private User approbateurN1;

    private LocalDateTime dateApprobationN1;

    @Column(columnDefinition = "TEXT")
    private String commentaireN1;

    @ManyToOne
    @JoinColumn(name = "approbateur_n2_id")
    private User approbateurN2;

    private LocalDateTime dateApprobationN2;

    @Column(columnDefinition = "TEXT")
    private String commentaireN2;

    @ManyToOne
    @JoinColumn(name = "validateur_id")
    private User validateur;

    @ManyToOne
    @JoinColumn(name = "archiveur_id")
    private User archiveur;

    private LocalDateTime dateArchivage;

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "document", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private Set<DocumentHistorique> historique = new HashSet<>();
}