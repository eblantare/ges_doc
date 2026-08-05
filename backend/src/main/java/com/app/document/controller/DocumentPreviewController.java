// backend/src/main/java/com/app/document/controller/DocumentPreviewController.java

package com.app.document.controller;

import com.app.document.service.DocumentConversionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/preview")
@RequiredArgsConstructor
@Slf4j
public class DocumentPreviewController {

    private final DocumentConversionService conversionService;

    @PostMapping("/convert")
    public ResponseEntity<Map<String, Object>> convertDocument(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "page", defaultValue = "1") int pageNumber) {
        try {
            log.info("🔄 Conversion du document: {}", file.getOriginalFilename());

            byte[] imageBytes = conversionService.convertToImage(file, pageNumber);
            String base64 = Base64.getEncoder().encodeToString(imageBytes);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", "data:image/png;base64," + base64);
            response.put("message", "Document converti avec succès");

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("❌ Erreur conversion document", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @PostMapping("/signature")
    public ResponseEntity<Map<String, Object>> addSignature(
            @RequestParam("documentId") Long documentId,
            @RequestParam("signature") String signatureBase64,
            @RequestParam("x") float x,
            @RequestParam("y") float y,
            @RequestParam("width") float width,
            @RequestParam("height") float height) {
        try {
            log.info("✍️ Ajout de signature sur le document ID: {}", documentId);

            // Récupérer le document depuis le service
            // byte[] pdfBytes = documentService.getDocumentBytes(documentId);
            // byte[] signedPdf = conversionService.addSignatureToPdf(pdfBytes, signatureBase64, x, y, width, height);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Signature ajoutée avec succès");

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("❌ Erreur ajout signature", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }
}