package com.app.document;  // ← Le package doit correspondre au chemin

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class GestionDocumentaireApplication {
    
    public static void main(String[] args) {
        SpringApplication.run(GestionDocumentaireApplication.class, args);
        System.out.println("✅ Application démarrée avec succès !");
        System.out.println("📁 Liquibase va s'exécuter automatiquement...");
    }
}