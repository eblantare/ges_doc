package com.app.document.model;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import javax.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "documents_historique")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DocumentHistorique {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    @ManyToOne
    @JoinColumn(name = "document_id")
    private Document document;
    
    private String action; // CREATION, SOUMISSION, APPROBATION, REJET, ARCHIVAGE
    
    @ManyToOne
    @JoinColumn(name = "utilisateur_id")
    private User utilisateur;
    
    private String commentaire;
    private LocalDateTime dateAction;
    private String ancienEtat;
    private String nouvelEtat;
}