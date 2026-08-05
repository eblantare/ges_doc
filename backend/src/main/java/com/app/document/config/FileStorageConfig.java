// backend/src/main/java/com/app/document/config/FileStorageConfig.java

package com.app.document.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import javax.annotation.PostConstruct;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class FileStorageConfig implements WebMvcConfigurer {

    // 🔥 Le même chemin que dans TdrService
    private static final String TDR_UPLOAD_DIR = "uploads/documents/tdrs";

    @PostConstruct
    public void init() {
        try {
            Path tdrPath = Paths.get(TDR_UPLOAD_DIR);
            if (!Files.exists(tdrPath)) {
                Files.createDirectories(tdrPath);
                System.out.println("✅ Dossier TDR créé: " + TDR_UPLOAD_DIR);
            }
            System.out.println("📁 Chemin absolu du dossier TDR: " + tdrPath.toAbsolutePath());
        } catch (Exception e) {
            System.err.println("❌ Erreur lors de la création des dossiers: " + e.getMessage());
        }
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // 🔥 Exposer le dossier pour accès direct via /uploads/**
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations("file:" + TDR_UPLOAD_DIR + "/");

        System.out.println("✅ Resource handlers configurés pour les uploads");
    }
}