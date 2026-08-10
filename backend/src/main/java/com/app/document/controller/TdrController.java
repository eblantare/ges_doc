// backend/src/main/java/com/app/document/controller/TdrController.java

package com.app.document.controller;

import com.app.document.exception.BusinessException;
import com.app.document.model.Tdr;
import com.app.document.service.TdrService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tdrs")
@RequiredArgsConstructor
@Slf4j
public class TdrController {
    private final TdrService tdrService;

    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllTdrs(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String statut,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dateDebut,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dateFin) {
        try {
            log.info("📋 Récupération des TDR - search: {}, statut: {}", search, statut);
            List<Tdr> tdrs = tdrService.getAllTdrs(search, statut, dateDebut, dateFin);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", tdrs);
            response.put("message", "TDR récupérés avec succès");
            response.put("count", tdrs.size());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("❌ Erreur récupération TDR", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            response.put("data", List.of());
            return ResponseEntity.status(500).body(response);
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getTdrById(@PathVariable Long id) {
        try {
            Tdr tdr = tdrService.getTdrById(id);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", tdr);
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(404).body(response);
        }
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> createTdr(
            @RequestParam String numero,
            @RequestParam String titre,
            @RequestParam String date,
            @RequestParam(required = false) String description,
            @RequestParam(required = false) String responsable,
            @RequestParam(required = false) String signature,
            @RequestParam(required = false) String cachet,
            @RequestParam(required = false) MultipartFile document) {
        try {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String username = auth != null ? auth.getName() : "system";

            // 🔥 VÉRIFICATION OBLIGATOIRE - Un document est requis
            if (document == null || document.isEmpty()) {
                log.warn("⚠️ Tentative de création TDR sans document");
                Map<String, Object> response = new HashMap<>();
                response.put("success", false);
                response.put("message", "Un document est obligatoire pour créer un TDR");
                return ResponseEntity.badRequest().body(response);
            }

            log.info("📝 Création TDR - numero: {}, titre: {}, document: {}",
                    numero, titre, document.getOriginalFilename());

            Tdr tdr = tdrService.createTdr(numero, titre, date, description, responsable,
                    signature, cachet, document, username);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", tdr);
            response.put("message", "TDR créé avec succès");
            return ResponseEntity.status(201).body(response);
        } catch (Exception e) {
            log.error("❌ Erreur création TDR", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateTdr(
            @PathVariable Long id,
            @RequestParam(required = false) String numero,
            @RequestParam(required = false) String titre,
            @RequestParam(required = false) String date,
            @RequestParam(required = false) String description,
            @RequestParam(required = false) String responsable,
            @RequestParam(required = false) String signature,
            @RequestParam(required = false) String cachet,
            @RequestParam(required = false) MultipartFile document) {
        try {
            log.info("🔄 Mise à jour TDR ID: {}", id);
            Tdr tdr = tdrService.updateTdr(id, numero, titre, date, description, responsable, signature, cachet, document);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", tdr);
            response.put("message", "TDR mis à jour avec succès");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("❌ Erreur mise à jour TDR", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deleteTdr(@PathVariable Long id) {
        try {
            log.info("🗑️ Suppression TDR ID: {}", id);
            tdrService.deleteTdr(id);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "TDR supprimé avec succès");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("❌ Erreur suppression TDR", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @PostMapping("/{id}/soumettre")
    public ResponseEntity<Map<String, Object>> soumettreTdr(@PathVariable Long id) {
        try {
            log.info("📤 Soumission TDR ID: {}", id);
            Tdr tdr = tdrService.soumettreTdr(id);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", tdr);
            response.put("message", "TDR soumis avec succès");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("❌ Erreur soumission TDR", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    // 🔥 Finalise réellement la signature côté serveur
    @PostMapping("/{id}/signer")
    public ResponseEntity<Map<String, Object>> signerTdr(@PathVariable Long id) {
        try {
            log.info("✍️ Finalisation signature TDR ID: {}", id);
            Tdr tdr = tdrService.marquerCommeSigne(id);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", tdr);
            response.put("message", "TDR marqué comme signé");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("❌ Erreur finalisation signature TDR", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

// backend/src/main/java/com/app/document/controller/TdrController.java

    @PostMapping("/{id}/soumettre-destinataires")
    public ResponseEntity<Map<String, Object>> soumettreAvecDestinataires(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        try {
            log.info("📤 Soumission TDR aux destinataires - ID: {}", id);

            @SuppressWarnings("unchecked")
            List<String> destinataires = (List<String>) body.get("destinataires");

            if (destinataires == null || destinataires.isEmpty()) {
                Map<String, Object> response = new HashMap<>();
                response.put("success", false);
                response.put("message", "Veuillez saisir au moins un destinataire");
                return ResponseEntity.badRequest().body(response);
            }

            Tdr tdr = tdrService.soumettreAvecDestinataires(id, destinataires);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", tdr);
            response.put("message", "TDR soumis avec succès aux destinataires");
            return ResponseEntity.ok(response);

        } catch (BusinessException e) {
            log.error("❌ Emails manquants", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            // 🔥 IMPORTANT : Renvoyer les emails manquants au frontend
            response.put("data", e.getData());
            return ResponseEntity.badRequest().body(response);
        } catch (Exception e) {
            log.error("❌ Erreur soumission TDR aux destinataires", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @PostMapping("/{id}/signature")
    public ResponseEntity<Map<String, Object>> addSignature(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        try {
            String signature = (String) body.get("signature");
            Float x = body.get("x") != null ? Float.valueOf(body.get("x").toString()) : null;
            Float y = body.get("y") != null ? Float.valueOf(body.get("y").toString()) : null;
            Float width = body.get("width") != null ? Float.valueOf(body.get("width").toString()) : null;
            Float height = body.get("height") != null ? Float.valueOf(body.get("height").toString()) : null;

            log.info("📝 Ajout signature TDR ID: {}, position: ({}, {})", id, x, y);
            Tdr tdr = tdrService.addSignature(id, signature, x, y, width, height);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", tdr);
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

    @PostMapping("/{id}/cachet")
    public ResponseEntity<Map<String, Object>> addCachet(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        try {
            String cachet = (String) body.get("cachet");
            Float x = body.get("x") != null ? Float.valueOf(body.get("x").toString()) : null;
            Float y = body.get("y") != null ? Float.valueOf(body.get("y").toString()) : null;
            Float width = body.get("width") != null ? Float.valueOf(body.get("width").toString()) : null;
            Float height = body.get("height") != null ? Float.valueOf(body.get("height").toString()) : null;

            log.info("📝 Ajout cachet TDR ID: {}, position: ({}, {})", id, x, y);
            Tdr tdr = tdrService.addCachet(id, cachet, x, y, width, height);

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", tdr);
            response.put("message", "Cachet ajouté avec succès");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("❌ Erreur ajout cachet", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }
}