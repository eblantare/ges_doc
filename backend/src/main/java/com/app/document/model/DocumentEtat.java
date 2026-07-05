package com.app.document.model;

public enum DocumentEtat {
    BROUILLON("Brouillon"),
    EN_ATTENTE_CHEF("En attente d'approbation du chef"),
    REJETE_CHEF("Rejeté par le chef"),
    EN_ATTENTE_DIRECTEUR("En attente d'approbation du directeur"),
    REJETE_DIRECTEUR("Rejeté par le directeur"),
    EN_COURS("En cours de traitement"),
    VALIDE("Validé"),
    ARCHIVE("Archivé"),
    REJETE("Rejeté");

    private final String libelle;

    DocumentEtat(String libelle) {
        this.libelle = libelle;
    }

    public String getLibelle() {
        return libelle;
    }
}