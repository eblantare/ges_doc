package com.app.document.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import javax.annotation.PostConstruct;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class FileStorageConfig implements WebMvcConfigurer {
    
    @Value("${file.upload-dir:./uploads/documents}")
    private String uploadDir;
    
    @Value("${file.pdf-dir:./uploads/pdfs}")
    private String pdfDir;
    
    @PostConstruct
    public void init() {
        try {
            // Créer les dossiers d'upload
            Path uploadPath = Paths.get(uploadDir);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
                System.out.println("✅ Dossier d'upload créé: " + uploadDir);
            }
            
            // Créer les dossiers PDF
            Path pdfPath = Paths.get(pdfDir);
            if (!Files.exists(pdfPath)) {
                Files.createDirectories(pdfPath);
                System.out.println("✅ Dossier PDF créé: " + pdfDir);
            }
            
        } catch (Exception e) {
            System.err.println("❌ Erreur lors de la création des dossiers: " + e.getMessage());
        }
    }
    
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // Exposer les dossiers d'upload pour accès web
        registry.addResourceHandler("/uploads/**")
            .addResourceLocations("file:" + uploadDir + "/", "file:" + pdfDir + "/");
    }
    
    /**
     * Vérifier et créer un dossier s'il n'existe pas
     */
    private void ensureDirectoryExists(String path) {
        File directory = new File(path);
        if (!directory.exists()) {
            directory.mkdirs();
        }
    }
}