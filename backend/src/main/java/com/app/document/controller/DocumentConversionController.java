// backend/src/main/java/com/app/document/controller/DocumentConversionController.java
// ⚠️ Adapte le package/mapping exact à ta structure existante si tu as déjà un controller
// pour ce service — ceci est un point d'entrée minimal à brancher.

package com.app.document.controller;

import com.app.document.service.DocumentConversionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequiredArgsConstructor
@Slf4j
public class DocumentConversionController {

    private final DocumentConversionService documentConversionService;

    /**
     * Convertit un fichier Office (docx/xlsx/pptx/...) en PDF fidèle,
     * utilisé par le frontend pour la prévisualisation avec conservation
     * exacte de la mise en forme (tableaux, styles, disposition).
     */
    @PostMapping(value = "/api/documents/convert-to-pdf", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<byte[]> convertToPdf(@RequestParam("file") MultipartFile file) {
        try {
            byte[] pdfBytes = documentConversionService.convertOfficeToPdf(file);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_PDF_VALUE)
                    .body(pdfBytes);
        } catch (IllegalArgumentException e) {
            log.warn("convert-to-pdf: requête invalide - {}", e.getMessage());
            return ResponseEntity.badRequest()
                    .header(HttpHeaders.CONTENT_TYPE, MediaType.TEXT_PLAIN_VALUE)
                    .body(e.getMessage().getBytes());
        } catch (Exception e) {
            // 🔥 On journalise la stack trace complète côté serveur ET on renvoie le message
            // dans le corps de la réponse, pour pouvoir diagnostiquer directement depuis
            // les DevTools du navigateur sans avoir à ouvrir les logs backend à chaque fois.
            log.error("convert-to-pdf: échec de la conversion", e);
            String message = e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName();
            return ResponseEntity.internalServerError()
                    .header(HttpHeaders.CONTENT_TYPE, MediaType.TEXT_PLAIN_VALUE)
                    .body(message.getBytes());
        }
    }
}
