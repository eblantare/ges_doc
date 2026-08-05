// backend/src/main/java/com/app/document/service/DocumentConversionService.java

package com.app.document.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;

@Service
@Slf4j
public class DocumentConversionService {

    // Extensions que LibreOffice sait convertir en PDF avec une fidélité correcte
    private static final List<String> OFFICE_EXTENSIONS = List.of(
            "doc", "docx", "xls", "xlsx", "ppt", "pptx", "odt", "ods", "odp", "rtf"
    );

    /**
     * Convertit un document en image pour la prévisualisation
     * Version simplifiée qui crée une image de prévisualisation pour tous les types
     * (conservée pour compatibilité avec DocumentPreviewController — utilisée en dernier
     * recours si la conversion PDF via LibreOffice n'est pas disponible/souhaitée).
     */
    public byte[] convertToImage(MultipartFile file, int pageNumber) throws IOException {
        String fileName = file.getOriginalFilename();
        if (fileName == null) {
            throw new IllegalArgumentException("Nom de fichier invalide");
        }

        String extension = fileName.substring(fileName.lastIndexOf(".") + 1).toLowerCase();

        // Créer une image de prévisualisation générique
        return createPreviewImage(file, extension);
    }

    private byte[] createPreviewImage(MultipartFile file, String extension) throws IOException {
        BufferedImage image = new BufferedImage(800, 600, BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = image.createGraphics();

        // Fond blanc
        graphics.setColor(Color.WHITE);
        graphics.fillRect(0, 0, 800, 600);

        // Bordure
        graphics.setColor(Color.LIGHT_GRAY);
        graphics.setStroke(new BasicStroke(2));
        graphics.drawRect(10, 10, 780, 580);

        // Titre
        graphics.setColor(new Color(33, 150, 243));
        graphics.setFont(new Font("Arial", Font.BOLD, 28));
        graphics.drawString("📄 Prévisualisation du document", 200, 80);

        // Type de document
        graphics.setColor(Color.GRAY);
        graphics.setFont(new Font("Arial", Font.PLAIN, 18));
        String typeLabel = getTypeLabel(extension);
        graphics.drawString("Type: " + typeLabel, 50, 150);
        graphics.drawString("Fichier: " + file.getOriginalFilename(), 50, 190);
        graphics.drawString("Taille: " + formatFileSize(file.getSize()), 50, 230);

        // Icone selon le type
        graphics.setFont(new Font("Arial", Font.PLAIN, 60));
        graphics.drawString(getIcon(extension), 350, 350);

        // Message
        graphics.setFont(new Font("Arial", Font.PLAIN, 14));
        graphics.setColor(new Color(255, 152, 0));
        graphics.drawString("💡 Astuce: Vous pouvez ajouter une signature en cliquant sur 'Créer une signature'", 50, 500);
        graphics.drawString("   puis glisser-déposer la signature sur cette zone.", 50, 530);

        // Pied de page
        graphics.setColor(Color.LIGHT_GRAY);
        graphics.setFont(new Font("Arial", Font.PLAIN, 10));
        graphics.drawString("Système de Gestion Documentaire - Version 1.0.0", 300, 580);

        graphics.dispose();

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        ImageIO.write(image, "PNG", baos);
        return baos.toByteArray();
    }

    private String getTypeLabel(String extension) {
        switch (extension) {
            case "pdf": return "Document PDF";
            case "docx": return "Document Word";
            case "xlsx": return "Document Excel";
            case "pptx": return "Présentation PowerPoint";
            case "png":
            case "jpg":
            case "jpeg":
            case "gif":
            case "bmp": return "Image";
            default: return "Document (" + extension + ")";
        }
    }

    private String getIcon(String extension) {
        switch (extension) {
            case "pdf": return "📄";
            case "docx": return "📝";
            case "xlsx": return "📊";
            case "pptx": return "📑";
            case "png":
            case "jpg":
            case "jpeg":
            case "gif":
            case "bmp": return "🖼️";
            default: return "📎";
        }
    }

    private String formatFileSize(long size) {
        if (size < 1024) return size + " octets";
        if (size < 1024 * 1024) return String.format("%.1f KB", size / 1024.0);
        return String.format("%.1f MB", size / (1024.0 * 1024.0));
    }

    /**
     * Convertit un fichier Office (docx/xlsx/pptx/...) en PDF fidele a l'original
     * en pilotant Microsoft Office (Word/Excel/PowerPoint) via COM automation
     * depuis un script PowerShell. C'est la methode a privilegier pour la
     * previsualisation : elle conserve tableaux, styles, soulignes et disposition exacte.
     *
     * Prerequis serveur : Microsoft Office installe, et le backend execute depuis
     * une session Windows interactive (l'automation COM d'Office n'est pas supportee
     * depuis un service Windows sans session, ni depuis un serveur Linux).
     */
    public byte[] convertOfficeToPdf(MultipartFile file) throws IOException, InterruptedException {
        String originalName = file.getOriginalFilename();
        if (originalName == null || !originalName.contains(".")) {
            throw new IllegalArgumentException("Nom de fichier invalide");
        }

        String extension = originalName.substring(originalName.lastIndexOf('.') + 1).toLowerCase();
        if (!OFFICE_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException("Extension non supportée pour la conversion PDF: " + extension);
        }

        Path tempDir = Files.createTempDirectory("doc-convert-");
        Path inputPath = tempDir.resolve("input." + extension);
        Path outputPath = tempDir.resolve("input.pdf");
        Path scriptPath = tempDir.resolve("convert-to-pdf.ps1");

        try {
            file.transferTo(inputPath.toFile());

            try (InputStream is = getClass().getResourceAsStream("/scripts/convert-to-pdf.ps1")) {
                if (is == null) {
                    throw new IOException("Script de conversion introuvable dans les ressources (scripts/convert-to-pdf.ps1)");
                }
                Files.copy(is, scriptPath);
            }

            // 🔥 Chemin absolu de powershell.exe : ProcessBuilder n'hérite pas toujours
            // du même PATH que le terminal (Windows renvoie l'erreur "CreateProcess error=2,
            // fichier introuvable" si on se contente de "powershell.exe" dans certains contextes
            // de lancement — IDE, service, environnement restreint, etc.).
            String systemRoot = System.getenv("SystemRoot");
            if (systemRoot == null || systemRoot.isBlank()) {
                systemRoot = "C:\\Windows";
            }
            Path powershellPath = Paths.get(systemRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
            String powershellExecutable = Files.exists(powershellPath) ? powershellPath.toString() : "powershell.exe";

            ProcessBuilder pb = new ProcessBuilder(
                    powershellExecutable,
                    "-NoProfile",
                    "-ExecutionPolicy", "Bypass",
                    "-File", scriptPath.toString(),
                    "-InputPath", inputPath.toString(),
                    "-OutputPath", outputPath.toString()
            );
            pb.redirectErrorStream(true);

            Process process = pb.start();
            StringBuilder processOutput = new StringBuilder();
            try (var reader = process.inputReader()) {
                reader.lines().forEach(line -> {
                    processOutput.append(line).append('\n');
                    log.debug("[convert-to-pdf] {}", line);
                });
            }

            boolean finished = process.waitFor(90, TimeUnit.SECONDS);
            if (!finished) {
                process.destroyForcibly();
                throw new IOException("Conversion Office (COM): délai dépassé (90s)");
            }
            if (process.exitValue() != 0) {
                throw new IOException("Conversion Office (COM) a échoué (code " + process.exitValue() + "): " + processOutput);
            }

            if (!Files.exists(outputPath)) {
                throw new IOException("Fichier PDF de sortie introuvable après conversion. Sortie du script: " + processOutput);
            }

            return Files.readAllBytes(outputPath);

        } finally {
            deleteRecursively(tempDir);
        }
    }

    private void deleteRecursively(Path dir) {
        try (Stream<Path> walk = Files.walk(dir)) {
            walk.sorted(Comparator.reverseOrder())
                    .forEach(p -> {
                        try {
                            Files.deleteIfExists(p);
                        } catch (IOException e) {
                            log.warn("Impossible de supprimer {}: {}", p, e.getMessage());
                        }
                    });
        } catch (IOException e) {
            log.warn("Nettoyage du dossier temporaire échoué {}: {}", dir, e.getMessage());
        }
    }

    /**
     * Ajoute une signature sur un document
     * Version simplifiée
     */
    public byte[] addSignatureToPdf(byte[] documentBytes, String signatureBase64, float x, float y, float width, float height) {
        log.info("Ajout de signature sur le document (version simplifiée)");
        // Pour l'instant, retourne le document original
        // Cette fonction sera implémentée lorsque les dépendances seront correctement chargées
        return documentBytes;
    }
}
