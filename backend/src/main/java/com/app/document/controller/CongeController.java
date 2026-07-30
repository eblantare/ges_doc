package com.app.document.controller;

import com.app.document.model.Conge;
import com.app.document.service.CongeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/conges")
@RequiredArgsConstructor
@Slf4j
public class CongeController {
    private final CongeService congeService;

    @GetMapping
    public ResponseEntity<Map<String, Object>> getAllConges(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String statut,
            @RequestParam(required = false) String nature,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dateDebut,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dateFin) {
        try {
            log.info("📋 Récupération des congés - search: {}, statut: {}, nature: {}", search, statut, nature);
            List<Conge> conges = congeService.getAllConges(search, statut, nature, dateDebut, dateFin);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", conges);
            response.put("message", "Succès");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("❌ Erreur", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> createConge(@RequestBody Conge conge) {
        try {
            log.info("📝 Création d'un congé: {}", conge);
            Conge created = congeService.createConge(conge);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", created);
            response.put("message", "Demande créée avec succès");
            return ResponseEntity.status(201).body(response);
        } catch (Exception e) {
            log.error("❌ Erreur création", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getCongeById(@PathVariable Long id) {
        try {
            log.info("📄 Récupération du congé ID: {}", id);
            Conge conge = congeService.getCongeById(id);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", conge);
            response.put("message", "Succès");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("❌ Erreur", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(404).body(response);
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateConge(@PathVariable Long id, @RequestBody Conge conge) {
        try {
            log.info("🔄 Mise à jour du congé ID: {}", id);
            log.info("📦 Données reçues: {}", conge);
            Conge updated = congeService.updateConge(id, conge);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", updated);
            response.put("message", "Demande mise à jour avec succès");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("❌ Erreur mise à jour", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deleteConge(@PathVariable Long id) {
        try {
            log.info("🗑️ Suppression du congé ID: {}", id);
            congeService.deleteConge(id);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Supprimé avec succès");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("❌ Erreur suppression", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }

    @PostMapping("/{id}/soumettre")
    public ResponseEntity<Map<String, Object>> soumettreConge(@PathVariable Long id) {
        try {
            log.info("📤 Soumission du congé ID: {}", id);
            Conge conge = congeService.soumettreConge(id);
            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("data", conge);
            response.put("message", "Demande soumise avec succès");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            log.error("❌ Erreur soumission", e);
            Map<String, Object> response = new HashMap<>();
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }
}