package com.app.document.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import com.app.document.model.Document;
import com.app.document.model.User;
import java.io.FileOutputStream;
import java.time.format.DateTimeFormatter;
import javax.annotation.PostConstruct;

@Service
@RequiredArgsConstructor
@Slf4j
public class PdfService {
    
    @Value("${file.pdf-dir:./uploads/pdfs}")
    private String pdfDir;
    
    @PostConstruct
    public void init() {
        try {
            java.nio.file.Files.createDirectories(java.nio.file.Paths.get(pdfDir));
        } catch (java.io.IOException e) {
            log.error("Impossible de créer le dossier PDF", e);
        }
    }
    
    /**
     * Générer un PDF à partir d'un document
     */
    public String genererPdf(Document document, boolean avecCachet) {
        try {
            String nomFichier = document.getReference() + ".pdf";
            String chemin = pdfDir + java.io.File.separator + nomFichier;
            
            // Création d'un PDF simple (à enrichir avec iText)
            try (FileOutputStream fos = new FileOutputStream(chemin)) {
                String content = genererContenuPdf(document, avecCachet);
                fos.write(content.getBytes());
            }
            
            log.info("PDF généré: {}", chemin);
            return chemin;
            
        } catch (Exception e) {
            log.error("Erreur lors de la génération du PDF", e);
            throw new RuntimeException("Impossible de générer le PDF", e);
        }
    }
    
    /**
     * Générer le contenu HTML/PDF du document
     */
    private String genererContenuPdf(Document document, boolean avecCachet) {
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd/MM/yyyy à HH:mm");
        
        StringBuilder sb = new StringBuilder();
        sb.append("<html><head><meta charset='UTF-8'><title>").append(document.getTitre()).append("</title>");
        sb.append("<style>");
        sb.append("body { font-family: Arial, sans-serif; margin: 40px; }");
        sb.append("h1 { color: #333; border-bottom: 2px solid #333; }");
        sb.append(".header { text-align: center; margin-bottom: 30px; }");
        sb.append(".content { margin: 20px 0; line-height: 1.6; }");
        sb.append(".footer { margin-top: 50px; font-size: 12px; color: #666; border-top: 1px solid #ccc; padding-top: 10px; }");
        sb.append(".signature { margin-top: 30px; }");
        sb.append(".cachet { float: right; }");
        sb.append("</style></head><body>");
        
        sb.append("<div class='header'>");
        sb.append("<h1>").append(document.getTitre()).append("</h1>");
        sb.append("<p><strong>Référence:</strong> ").append(document.getReference()).append("</p>");
        sb.append("<p><strong>Date:</strong> ").append(document.getDateCreation().format(formatter)).append("</p>");
        sb.append("</div>");
        
        if (document.getCreateur() != null) {
            sb.append("<p><strong>Auteur:</strong> ").append(document.getCreateur().getNom())
              .append(" ").append(document.getCreateur().getPrenom()).append("</p>");
        }
        
        sb.append("<div class='content'>");
        sb.append("<h3>Description</h3>");
        sb.append("<p>").append(document.getDescription() != null ? document.getDescription() : "").append("</p>");
        sb.append("<h3>Contenu</h3>");
        sb.append("<p>").append(document.getContenu() != null ? document.getContenu() : "").append("</p>");
        sb.append("</div>");
        
        if (avecCachet && document.getSignatureElectronique() != null) {
            sb.append("<div class='signature'>");
            sb.append("<hr/>");
            sb.append("<p><strong>Signature électronique:</strong> ").append(document.getSignatureElectronique()).append("</p>");
            if (document.getCachetAppose() != null) {
                sb.append("<div class='cachet'>");
                sb.append("<img src='data:image/png;base64,").append(document.getCachetAppose()).append("' width='150'/>");
                sb.append("</div>");
            }
            sb.append("<p><strong>Date de signature:</strong> ").append(document.getDateSignature() != null ? 
                      document.getDateSignature().format(formatter) : "").append("</p>");
            sb.append("</div>");
        }
        
        sb.append("<div class='footer'>");
        sb.append("<p>Document généré automatiquement par le système de gestion documentaire</p>");
        sb.append("<p>Ce document est officiel et engage la responsabilité de l'administration</p>");
        sb.append("</div>");
        
        sb.append("</body></html>");
        return sb.toString();
    }
    
    /**
     * Ajouter un cachet sur un PDF existant
     */
    public void ajouterCachet(String pdfPath, String cachetBase64) {
        log.info("Ajout du cachet sur le PDF: {}", pdfPath);
        // À implémenter avec iText
    }
}