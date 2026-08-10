package com.app.document.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import com.app.document.model.Document;
import com.app.document.repository.DocumentRepository;
import com.app.document.exception.ResourceNotFoundException;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Service
@RequiredArgsConstructor
@Slf4j
public class FileStorageService {

    private final DocumentRepository documentRepository;

    private final String uploadDir = "uploads/documents/";
    private final String pdfDir = "uploads/pdfs/";
    private final String scanDir = "uploads/scans/";

    // 🔥 AJOUT : Méthode storeFile (alias de stockerFichier)
    public String storeFile(MultipartFile file) {
        return stockerFichier(file, "DOC_" + System.currentTimeMillis());
    }

    // backend/src/main/java/com/app/document/service/FileStorageService.java

    public String stockerFichier(MultipartFile file, String reference) {
        try {
            // 🔥 Utiliser un chemin relatif constant
            String uploadDir = "uploads/documents/";
            Path uploadPath = Paths.get(uploadDir);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            String originalFilename = file.getOriginalFilename();
            String extension = "";
            if (originalFilename != null && originalFilename.contains(".")) {
                extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            }

            // 🔥 Utiliser la référence + timestamp pour éviter les conflits de noms
            String filename = reference + "_" + System.currentTimeMillis() + extension;
            Path filePath = uploadPath.resolve(filename);

            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

            log.info("📁 Fichier stocké : {}", filePath.toString());

            // 🔥 Retourner le chemin RELATIF (pour la base de données)
            return "uploads/documents/" + filename;
        } catch (IOException e) {
            log.error("Erreur lors du stockage du fichier", e);
            throw new RuntimeException("Erreur lors du stockage du fichier", e);
        }
    }

    public String stockerScan(MultipartFile file, String reference) {
        try {
            Path scanPath = Paths.get(scanDir);
            if (!Files.exists(scanPath)) {
                Files.createDirectories(scanPath);
            }

            String filename = "scan_" + reference + "_" + System.currentTimeMillis() + ".pdf";
            Path filePath = scanPath.resolve(filename);
            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

            log.info("Scan stocké : {}", filePath.toString());
            return filePath.toString();
        } catch (IOException e) {
            log.error("Erreur lors du stockage du scan", e);
            throw new RuntimeException("Erreur lors du stockage du scan", e);
        }
    }

    public Resource downloadDocument(Long documentId) {
        try {
            Document document = documentRepository.findById(documentId)
                    .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

            if (document.getCheminFichierOriginal() == null) {
                throw new RuntimeException("Aucun fichier original associé à ce document");
            }

            Path filePath = Paths.get(document.getCheminFichierOriginal());
            Resource resource = new UrlResource(filePath.toUri());

            if (!resource.exists()) {
                log.warn("Fichier non trouvé : {}", document.getCheminFichierOriginal());
                return createFallbackDocument(document);
            }

            return resource;
        } catch (Exception e) {
            log.error("Erreur lors du téléchargement du document", e);
            throw new RuntimeException("Erreur lors du téléchargement du document", e);
        }
    }

    public Resource downloadPdf(Long documentId) {
        try {
            Document document = documentRepository.findById(documentId)
                    .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

            if (document.getCheminPdf() == null || document.getCheminPdf().isEmpty()) {
                log.info("Aucun PDF trouvé pour le document {}, génération en cours...", documentId);
                return generateAndDownloadPdf(document);
            }

            Path pdfPath = Paths.get(document.getCheminPdf());
            Resource resource = new UrlResource(pdfPath.toUri());

            if (!resource.exists()) {
                log.warn("PDF non trouvé : {}, régénération...", document.getCheminPdf());
                return generateAndDownloadPdf(document);
            }

            return resource;
        } catch (Exception e) {
            log.error("Erreur lors du téléchargement du PDF", e);
            throw new RuntimeException("Erreur lors du téléchargement du PDF: " + e.getMessage(), e);
        }
    }

    private Resource generateAndDownloadPdf(Document document) {
        try {
            Path pdfPath = Paths.get(pdfDir);
            if (!Files.exists(pdfPath)) {
                Files.createDirectories(pdfPath);
            }

            String pdfContent = generatePdfContent(document);
            String filename = "doc_" + document.getReference() + "_" + System.currentTimeMillis() + ".pdf";
            Path filePath = pdfPath.resolve(filename);

            Files.write(filePath, pdfContent.getBytes());

            document.setCheminPdf(filePath.toString());
            documentRepository.save(document);

            log.info("PDF généré avec succès : {}", filePath.toString());

            return new UrlResource(filePath.toUri());
        } catch (Exception e) {
            log.error("Erreur lors de la génération du PDF", e);
            throw new RuntimeException("Erreur lors de la génération du PDF", e);
        }
    }

    private Resource createFallbackDocument(Document document) {
        try {
            String content = "Document: " + document.getTitre() + "\n";
            content += "Référence: " + document.getReference() + "\n";
            content += "Description: " + (document.getDescription() != null ? document.getDescription() : "Aucune") + "\n";
            content += "Contenu: " + (document.getContenu() != null ? document.getContenu() : "Aucun") + "\n";
            content += "Créé le: " + document.getDateCreation() + "\n";

            Path tempPath = Paths.get(uploadDir);
            if (!Files.exists(tempPath)) {
                Files.createDirectories(tempPath);
            }

            String filename = "fallback_" + document.getReference() + ".txt";
            Path filePath = tempPath.resolve(filename);
            Files.write(filePath, content.getBytes());

            return new UrlResource(filePath.toUri());
        } catch (Exception e) {
            log.error("Erreur lors de la création du fichier de fallback", e);
            throw new RuntimeException("Impossible de créer un fichier de fallback", e);
        }
    }

    private String generatePdfContent(Document document) {
        StringBuilder sb = new StringBuilder();
        sb.append("========================================\n");
        sb.append("            DOCUMENT OFFICIEL           \n");
        sb.append("========================================\n\n");
        sb.append("Titre       : ").append(document.getTitre()).append("\n");
        sb.append("Référence   : ").append(document.getReference()).append("\n");
        sb.append("Catégorie   : ").append(document.getCategorie() != null ? document.getCategorie() : "Non définie").append("\n");
        sb.append("Créé le     : ").append(document.getDateCreation()).append("\n");
        sb.append("Créé par    : ").append(document.getCreateur() != null ? document.getCreateur().getNom() + " " + document.getCreateur().getPrenom() : "Inconnu").append("\n");
        sb.append("Statut      : ").append(document.getEtat()).append("\n");
        sb.append("----------------------------------------\n\n");
        sb.append("DESCRIPTION :\n");
        sb.append(document.getDescription() != null ? document.getDescription() : "Aucune description").append("\n\n");
        sb.append("CONTENU :\n");
        sb.append(document.getContenu() != null ? document.getContenu() : "Aucun contenu").append("\n\n");
        sb.append("========================================\n");
        sb.append("Document généré le : ").append(LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm:ss"))).append("\n");
        sb.append("========================================\n");

        return sb.toString();
    }

    public void genererPdfSigne(Document document) {
        try {
            log.info("Génération du PDF signé pour le document ID: {}", document.getId());

            Path pdfPath = Paths.get(pdfDir);
            if (!Files.exists(pdfPath)) {
                Files.createDirectories(pdfPath);
            }

            StringBuilder content = new StringBuilder();
            content.append("========================================\n");
            content.append("            DOCUMENT OFFICIEL           \n");
            content.append("========================================\n\n");
            content.append("Titre       : ").append(document.getTitre()).append("\n");
            content.append("Référence   : ").append(document.getReference()).append("\n");
            content.append("Catégorie   : ").append(document.getCategorie() != null ? document.getCategorie() : "Non définie").append("\n");
            content.append("Créé le     : ").append(document.getDateCreation()).append("\n");
            content.append("Statut      : ").append(document.getEtat()).append("\n");
            content.append("----------------------------------------\n\n");

            content.append("DESCRIPTION :\n");
            content.append(document.getDescription() != null ? document.getDescription() : "Aucune description").append("\n\n");

            content.append("CONTENU :\n");
            content.append(document.getContenu() != null ? document.getContenu() : "Aucun contenu").append("\n\n");

            content.append("========================================\n");
            content.append("           SIGNATURES OFFICIELLES      \n");
            content.append("========================================\n\n");

            if (document.getSignatureChef() != null) {
                content.append("✅ Signature du Chef :\n");
                content.append("   Date : ").append(document.getDateSignatureChef()).append("\n");
                if (document.getCommentaireChef() != null) {
                    content.append("   Commentaire : ").append(document.getCommentaireChef()).append("\n");
                }
                content.append("\n");
            }

            if (document.getSignatureDirecteur() != null) {
                content.append("✅ Signature du Directeur :\n");
                content.append("   Date : ").append(document.getDateSignatureDirecteur()).append("\n");
                if (document.getCommentaireDirecteur() != null) {
                    content.append("   Commentaire : ").append(document.getCommentaireDirecteur()).append("\n");
                }
                content.append("\n");
            }

            if (document.getCachetAppose() != null) {
                content.append("✅ Cachet officiel :\n");
                content.append("   ").append(document.getCachetAppose()).append("\n\n");
            }

            content.append("========================================\n");
            content.append("Document validé le : ").append(document.getDateValidation()).append("\n");
            content.append("========================================\n");

            String filename = "doc_" + document.getReference() + "_signe_" + System.currentTimeMillis() + ".pdf";
            Path filePath = pdfPath.resolve(filename);
            Files.write(filePath, content.toString().getBytes(StandardCharsets.UTF_8));

            document.setCheminPdf(filePath.toString());
            documentRepository.save(document);

            log.info("PDF signé généré avec succès : {}", filePath.toString());

        } catch (IOException e) {
            log.error("Erreur lors de la génération du PDF signé", e);
            throw new RuntimeException("Erreur lors de la génération du PDF signé", e);
        }
    }

    public void genererPdfAvecCachet(Document document) {
        try {
            String content = generatePdfContent(document);
            content += "\n\n";
            content += "========================================\n";
            content += "           CACHET OFFICIEL             \n";
            content += "========================================\n";
            content += "Signé le : " + LocalDateTime.now() + "\n";
            content += "Cachet : " + (document.getCachetAppose() != null ? document.getCachetAppose() : "Non apposé") + "\n";
            content += "========================================\n";

            Path pdfPath = Paths.get(pdfDir);
            if (!Files.exists(pdfPath)) {
                Files.createDirectories(pdfPath);
            }

            String filename = "doc_" + document.getReference() + "_cachet_" + System.currentTimeMillis() + ".pdf";
            Path filePath = pdfPath.resolve(filename);
            Files.write(filePath, content.getBytes());

            document.setCheminPdf(filePath.toString());
            documentRepository.save(document);

            log.info("PDF avec cachet généré : {}", filePath.toString());
        } catch (Exception e) {
            log.error("Erreur lors de la génération du PDF avec cachet", e);
            throw new RuntimeException("Erreur lors de la génération du PDF avec cachet", e);
        }
    }

    public void deleteDocumentFiles(Document document) {
        try {
            if (document.getCheminFichierOriginal() != null) {
                Path filePath = Paths.get(document.getCheminFichierOriginal());
                if (Files.exists(filePath)) {
                    Files.delete(filePath);
                    log.info("Fichier original supprimé : {}", filePath.toString());
                }
            }
            if (document.getCheminPdf() != null) {
                Path pdfPath = Paths.get(document.getCheminPdf());
                if (Files.exists(pdfPath)) {
                    Files.delete(pdfPath);
                    log.info("PDF supprimé : {}", pdfPath.toString());
                }
            }
            if (document.getCheminScan() != null) {
                Path scanPath = Paths.get(document.getCheminScan());
                if (Files.exists(scanPath)) {
                    Files.delete(scanPath);
                    log.info("Scan supprimé : {}", scanPath.toString());
                }
            }
        } catch (IOException e) {
            log.error("Erreur lors de la suppression des fichiers", e);
        }
    }

    public String getContentType(Long documentId) {
        Document document = documentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

        if (document.getCheminFichierOriginal() == null) {
            return "application/octet-stream";
        }

        String path = document.getCheminFichierOriginal();
        if (path.endsWith(".pdf")) {
            return "application/pdf";
        } else if (path.endsWith(".doc") || path.endsWith(".docx")) {
            return "application/msword";
        } else if (path.endsWith(".xls") || path.endsWith(".xlsx")) {
            return "application/vnd.ms-excel";
        } else if (path.endsWith(".txt")) {
            return "text/plain";
        } else if (path.endsWith(".jpg") || path.endsWith(".jpeg")) {
            return "image/jpeg";
        } else if (path.endsWith(".png")) {
            return "image/png";
        }
        return "application/octet-stream";
    }

    public String exporterDocument(Document document, String format) {
        try {
            String content = generatePdfContent(document);
            String filename = "export_" + document.getReference() + "." + format.toLowerCase();

            Path exportPath = Paths.get(uploadDir);
            if (!Files.exists(exportPath)) {
                Files.createDirectories(exportPath);
            }

            Path filePath = exportPath.resolve(filename);
            Files.write(filePath, content.getBytes());

            log.info("Document exporté : {}", filePath.toString());
            return filePath.toString();
        } catch (Exception e) {
            log.error("Erreur lors de l'export", e);
            throw new RuntimeException("Erreur lors de l'export", e);
        }
    }

    public String copierFichier(String sourcePath, String reference) {
        try {
            Path source = Paths.get(sourcePath);
            if (!Files.exists(source)) {
                throw new RuntimeException("Fichier source non trouvé: " + sourcePath);
            }

            Path uploadPath = Paths.get(uploadDir);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            String filename = source.getFileName().toString();
            String extension = "";
            if (filename.contains(".")) {
                extension = filename.substring(filename.lastIndexOf("."));
            }
            String newFilename = reference + "_copie_" + System.currentTimeMillis() + extension;
            Path target = uploadPath.resolve(newFilename);

            Files.copy(source, target, StandardCopyOption.REPLACE_EXISTING);

            log.info("Fichier copié: {} -> {}", sourcePath, target.toString());
            return target.toString();
        } catch (IOException e) {
            log.error("Erreur lors de la copie du fichier", e);
            throw new RuntimeException("Erreur lors de la copie du fichier", e);
        }
    }
}