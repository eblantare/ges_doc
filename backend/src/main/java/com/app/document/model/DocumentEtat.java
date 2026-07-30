// C:\Users\DELL\Documents\projets\java\gestion-doc\backend\src\main\java\com\app\document\model\DocumentEtat.java

package com.app.document.model;

public enum DocumentEtat {
    BROUILLON("Brouillon"),
    EN_ATTENTE_CHEF("En attente d'approbation du chef"),
    REJETE_CHEF("Rejeté par le chef"),
    EN_ATTENTE_DIRECTEUR("En attente d'approbation du directeur"),
    REJETE_DIRECTEUR("Rejeté par le directeur"),
    EN_COURS("En cours de traitement"),
    VALIDE("Validé"),
    ENVOYE("Envoyé"),
    RECU("Reçu"),
    ARCHIVE("Archivé"),
    SOUMIS("Soumis"),        // 🔥 Changé de "soumis" à "Soumis"
    CLOTURE("Cloturé"),
    REJETE("Rejeté"),
    RETOURNE("Retourné pour correction"),  // 🆕
    TRANSFERE("Transféré au service");     // 🆕

    private final String libelle;

    DocumentEtat(String libelle) {
        this.libelle = libelle;
    }

    public String getLibelle() {
        return libelle;
    }
}