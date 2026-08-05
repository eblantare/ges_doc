// backend/src/main/java/com/app/document/service/TdrService.java

package com.app.document.service;

import com.app.document.model.Tdr;
import com.app.document.repository.TdrRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class TdrService {
    private final TdrRepository tdrRepository;
    private static final String UPLOAD_DIR = "uploads/documents/tdrs";
    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");

    public List<Tdr> getAllTdrs(String search, String statut, LocalDateTime dateDebut, LocalDateTime dateFin) {
        try {
            log.info("📋 Récupération des TDR - search: {}, statut: {}, dateDebut: {}, dateFin: {}",
                    search, statut, dateDebut, dateFin);

            List<Tdr> tdrs = tdrRepository.searchByText(search);

            log.info("📊 TDR trouvés après recherche: {}", tdrs.size());

            if (statut != null && !statut.isEmpty()) {
                try {
                    Tdr.StatutTdr statutEnum = Tdr.StatutTdr.valueOf(statut);
                    tdrs = tdrs.stream()
                            .filter(t -> t.getStatut() == statutEnum)
                            .collect(Collectors.toList());
                    log.info("📊 Après filtrage statut '{}': {}", statut, tdrs.size());
                } catch (IllegalArgumentException e) {
                    log.warn("⚠️ Statut invalide: {}", statut);
                }
            }

            if (dateDebut != null) {
                tdrs = tdrs.stream()
                        .filter(t -> t.getDate() != null && !t.getDate().isBefore(dateDebut))
                        .collect(Collectors.toList());
                log.info("📊 Après filtrage dateDebut: {}", tdrs.size());
            }

            if (dateFin != null) {
                tdrs = tdrs.stream()
                        .filter(t -> t.getDate() != null && !t.getDate().isAfter(dateFin))
                        .collect(Collectors.toList());
                log.info("📊 Après filtrage dateFin: {}", tdrs.size());
            }

            log.info("✅ Total TDR récupérés: {}", tdrs.size());
            return tdrs;
        } catch (Exception e) {
            log.error("❌ Erreur récupération TDR", e);
            return List.of();
        }
    }

    public Tdr getTdrById(Long id) {
        return tdrRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("TDR non trouvé avec l'ID: " + id));
    }

    private LocalDateTime parseDate(String dateStr) {
        if (dateStr == null || dateStr.isEmpty()) {
            return LocalDateTime.now();
        }

        try {
            String cleanDate = dateStr.trim();

            if (cleanDate.contains("T")) {
                if (cleanDate.endsWith("T") || cleanDate.length() <= 10) {
                    cleanDate = cleanDate.split("T")[0] + "T00:00:00";
                }
                if (cleanDate.matches("\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}")) {
                    cleanDate = cleanDate + ":00";
                }
                return LocalDateTime.parse(cleanDate, DATE_FORMATTER);
            }

            if (cleanDate.matches("\\d{4}-\\d{2}-\\d{2}")) {
                return LocalDateTime.parse(cleanDate + "T00:00:00", DATE_FORMATTER);
            }

            if (cleanDate.matches("\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}")) {
                return LocalDateTime.parse(cleanDate, DATE_FORMATTER);
            }

            return LocalDateTime.parse(cleanDate);
        } catch (Exception e) {
            log.error("❌ Erreur lors du parsing de la date: {}, utilisation de la date actuelle", dateStr, e);
            return LocalDateTime.now();
        }
    }

    @Transactional
    public Tdr createTdr(String numero, String titre, String date, String description,
                         String responsable, String signature, String cachet,
                         MultipartFile document, String username) {
        try {
            log.info("Création TDR - numero: {}, titre: {}, date reçue: {}", numero, titre, date);

            Tdr tdr = new Tdr();
            tdr.setNumero(numero);
            tdr.setTitre(titre);

            tdr.setDate(parseDate(date));

            tdr.setDescription(description);
            tdr.setResponsable(responsable);
            tdr.setSignature(signature);
            tdr.setCachet(cachet);
            tdr.setStatut(Tdr.StatutTdr.BROUILLON);
            tdr.setCreateurId(1L);
            tdr.setNomCreateur(username);

            if (document != null && !document.isEmpty()) {
                String documentUrl = saveDocument(document);
                tdr.setDocumentUrl(documentUrl);
            }

            Tdr saved = tdrRepository.save(tdr);
            log.info("✅ TDR créé avec succès - ID: {}, Date: {}", saved.getId(), saved.getDate());
            return saved;
        } catch (Exception e) {
            log.error("❌ Erreur création TDR", e);
            throw new RuntimeException("Erreur lors de la création du TDR: " + e.getMessage());
        }
    }

    @Transactional
    public Tdr updateTdr(Long id, String numero, String titre, String date,
                         String description, String responsable, String signature,
                         String cachet, MultipartFile document) {
        try {
            Tdr tdr = getTdrById(id);

            if (numero != null) tdr.setNumero(numero);
            if (titre != null) tdr.setTitre(titre);
            if (date != null && !date.isEmpty()) {
                tdr.setDate(parseDate(date));
            }
            if (description != null) tdr.setDescription(description);
            if (responsable != null) tdr.setResponsable(responsable);
            if (signature != null) tdr.setSignature(signature);
            if (cachet != null) tdr.setCachet(cachet);

            if (document != null && !document.isEmpty()) {
                String documentUrl = saveDocument(document);
                tdr.setDocumentUrl(documentUrl);
            }

            Tdr saved = tdrRepository.save(tdr);
            log.info("✅ TDR mis à jour - ID: {}, Date: {}", saved.getId(), saved.getDate());
            return saved;
        } catch (Exception e) {
            log.error("❌ Erreur mise à jour TDR", e);
            throw new RuntimeException("Erreur lors de la mise à jour du TDR: " + e.getMessage());
        }
    }

    @Transactional
    public void deleteTdr(Long id) {
        try {
            Tdr tdr = getTdrById(id);
            if (tdr.getDocumentUrl() != null) {
                deleteDocument(tdr.getDocumentUrl());
            }
            tdrRepository.deleteById(id);
            log.info("✅ TDR supprimé - ID: {}", id);
        } catch (Exception e) {
            log.error("❌ Erreur suppression TDR", e);
            throw new RuntimeException("Erreur lors de la suppression du TDR: " + e.getMessage());
        }
    }

    @Transactional
    public Tdr soumettreTdr(Long id) {
        try {
            Tdr tdr = getTdrById(id);
            tdr.setStatut(Tdr.StatutTdr.EN_COURS);
            return tdrRepository.save(tdr);
        } catch (Exception e) {
            log.error("❌ Erreur soumission TDR", e);
            throw new RuntimeException("Erreur lors de la soumission du TDR: " + e.getMessage());
        }
    }

    // 🔥 Finalise réellement la signature côté serveur : sans ça, le clic sur "Signer" côté
    // frontend ne changeait qu'un état local React, qui repartait à zéro à chaque réouverture
    // du document (le TDR redemandait toujours une signature, et le bouton "Télécharger"
    // disparaissait puisqu'il dépend de ce statut).
    @Transactional
    public Tdr marquerCommeSigne(Long id) {
        try {
            Tdr tdr = getTdrById(id);
            tdr.setStatut(Tdr.StatutTdr.SIGNE);
            Tdr saved = tdrRepository.save(tdr);
            log.info("✅ TDR marqué comme SIGNE - ID: {}", saved.getId());
            return saved;
        } catch (Exception e) {
            log.error("❌ Erreur passage au statut SIGNE", e);
            throw new RuntimeException("Erreur lors de la finalisation de la signature: " + e.getMessage());
        }
    }

    @Transactional
    public Tdr addSignature(Long id, String signature, Float x, Float y, Float width, Float height) {
        try {
            Tdr tdr = getTdrById(id);
            tdr.setSignature(signature);
            if (x != null) tdr.setSignatureX(x);
            if (y != null) tdr.setSignatureY(y);
            if (width != null) tdr.setSignatureWidth(width);
            if (height != null) tdr.setSignatureHeight(height);
            return tdrRepository.save(tdr);
        } catch (Exception e) {
            log.error("❌ Erreur ajout signature", e);
            throw new RuntimeException("Erreur lors de l'ajout de la signature: " + e.getMessage());
        }
    }

    @Transactional
    public Tdr addCachet(Long id, String cachet, Float x, Float y, Float width, Float height) {
        try {
            Tdr tdr = getTdrById(id);
            tdr.setCachet(cachet);
            if (x != null) tdr.setCachetX(x);
            if (y != null) tdr.setCachetY(y);
            if (width != null) tdr.setCachetWidth(width);
            if (height != null) tdr.setCachetHeight(height);
            return tdrRepository.save(tdr);
        } catch (Exception e) {
            log.error("❌ Erreur ajout cachet", e);
            throw new RuntimeException("Erreur lors de l'ajout du cachet: " + e.getMessage());
        }
    }

    private String saveDocument(MultipartFile file) {
        try {
            Path uploadPath = Paths.get(UPLOAD_DIR);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
            }

            String originalFilename = file.getOriginalFilename();
            String extension = originalFilename.substring(originalFilename.lastIndexOf("."));
            String filename = UUID.randomUUID().toString() + extension;
            Path filePath = uploadPath.resolve(filename);

            Files.write(filePath, file.getBytes());

            return "/api/files/" + filename;
        } catch (IOException e) {
            log.error("❌ Erreur sauvegarde document", e);
            throw new RuntimeException("Erreur lors de la sauvegarde du document");
        }
    }

    private void deleteDocument(String documentUrl) {
        try {
            if (documentUrl != null && !documentUrl.isEmpty()) {
                String fileName = documentUrl.substring(documentUrl.lastIndexOf("/") + 1);
                Path filePath = Paths.get(UPLOAD_DIR, fileName);
                Files.deleteIfExists(filePath);
            }
        } catch (IOException e) {
            log.warn("⚠️ Erreur suppression document: {}", documentUrl, e);
        }
    }
}
