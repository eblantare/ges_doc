package com.app.document.controller;

import com.app.document.model.DocumentEtat;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import com.app.document.model.Document;
import com.app.document.model.DocumentHistorique;
import com.app.document.dto.ApiResponse;
import com.app.document.dto.ApprovalRequest;
import com.app.document.dto.DocumentDTO;
import com.app.document.service.DocumentService;
import com.app.document.service.FileStorageService;

import javax.validation.Valid;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/documents")
@RequiredArgsConstructor
public class DocumentController {

    private final DocumentService documentService;
    private final FileStorageService fileStorageService;

    // ==================== CRÉATION ET GESTION ====================

    @PostMapping("/creer")
    public ResponseEntity<ApiResponse<Document>> creerDocument(
            @Valid @ModelAttribute DocumentDTO documentDTO,
            @AuthenticationPrincipal UserDetails userDetails) {

        Document document = documentService.creerDocument(documentDTO, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(document, "Document créé avec succès"));
    }

    // ==================== NOUVEAU : Endpoint pour Ordre de Mission ====================
    @PostMapping("/ordres-mission")
    public ResponseEntity<ApiResponse<Document>> creerOrdreMission(
            @RequestParam("data") String dataJson,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @AuthenticationPrincipal UserDetails userDetails) {

        try {
            ObjectMapper mapper = new ObjectMapper();
            Map<String, Object> missionData = mapper.readValue(dataJson, Map.class);

            // 1️⃣ Extraire la référence saisie par l'utilisateur
            String referenceSaisie = (String) missionData.get("reference");

            // Construction du DTO (SANS LA RÉFÉRENCE)
            DocumentDTO dto = new DocumentDTO();
            dto.setCategorie("ORDRE_MISSION");
            // On utilise la référence pour le titre, ou un titre par défaut
            String titre = (referenceSaisie == null || referenceSaisie.isBlank())
                    ? "Ordre de mission - " + missionData.getOrDefault("dateEmission", "Date inconnue")
                    : referenceSaisie;
            dto.setTitre(titre);
            dto.setEtat("BROUILLON");

            // 2️⃣ Création du document (le service va générer la référence DOC-xxxx)
            Document document = documentService.creerDocument(dto, userDetails.getUsername());

            // 🔥 CORRECTION ULTIME : On force la référence correcte (celle de l'utilisateur)
            document.setReference(titre);
            document = documentService.updateDocumentReference(document.getId(), titre);

            // 3️⃣ Stockage du JSON brut dans 'contenu'
            document.setContenu(dataJson);
            document = documentService.updateDocumentContenu(document.getId(), dataJson);

            // 4️⃣ Upload du fichier s'il est présent
            // Dans DocumentController.java - méthode creerOrdreMission

            if (file != null && !file.isEmpty()) {
                String storedFileName = fileStorageService.storeFile(file);
                document.setCheminFichierOriginal(storedFileName);
                document.setNomFichier(file.getOriginalFilename()); // 🔥 AJOUTER CETTE LIGNE
                document.setTypeFichier(file.getContentType());
                document.setTailleFichier(file.getSize());
                document = documentService.updateDocumentFileName(document.getId(), file.getOriginalFilename());
            }

            return ResponseEntity.ok(ApiResponse.success(document, "Ordre de mission créé avec succès"));

        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Erreur lors de la création de l'ordre de mission : " + e.getMessage(), 400));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Document>> getDocumentById(@PathVariable Long id) {
        Document document = documentService.getDocumentById(id);
        return ResponseEntity.ok(ApiResponse.success(document, "Document récupéré avec succès"));
    }

    // DocumentController.java - Méthode updateDocument corrigée

    // ==================== MISE À JOUR (CORRIGÉE) ====================
    @PutMapping(value = "/{id}", consumes = {MediaType.MULTIPART_FORM_DATA_VALUE})
    public ResponseEntity<ApiResponse<Document>> updateDocument(
            @PathVariable Long id,
            @RequestParam("data") String dataJson,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @AuthenticationPrincipal UserDetails userDetails) {

        System.out.println("========================================");
        System.out.println("📤 UPDATE DOCUMENT (CORRIGÉ) - ID: " + id);
        System.out.println("📤 JSON reçu: " + dataJson);
        System.out.println("========================================");

        try {
            // 1. Parser le JSON pour récupérer les champs
            ObjectMapper mapper = new ObjectMapper();
            Map<String, Object> missionData = mapper.readValue(dataJson, Map.class);

            // 2. Récupérer le document existant
            Document document = documentService.getDocumentById(id);

            // 3. Mettre à jour les champs du document depuis le JSON
            if (missionData.containsKey("reference")) {
                document.setReference((String) missionData.get("reference"));
            }
            if (missionData.containsKey("titre")) {
                document.setTitre((String) missionData.get("titre"));
            }
            if (missionData.containsKey("description")) {
                document.setDescription((String) missionData.get("description"));
            }
            if (missionData.containsKey("categorie")) {
                document.setCategorie((String) missionData.get("categorie"));
            }
            if (missionData.containsKey("motCle")) {
                document.setMotCle((String) missionData.get("motCle"));
            }
            // ⚠️ Important : On stocke le JSON brut dans le champ 'contenu' pour pouvoir relire les données (Chauffeur, Dates, etc.) dans le tableau
            document.setContenu(dataJson);

            // 4. Mettre à jour le statut s'il est présent
            if (missionData.containsKey("etat")) {
                String etatStr = ((String) missionData.get("etat")).toUpperCase().trim();
                try {
                    document.setEtat(DocumentEtat.valueOf(etatStr));
                    System.out.println("📤 Statut mis à jour: " + document.getEtat());
                } catch (IllegalArgumentException e) {
                    System.out.println("⚠️ Statut invalide: " + etatStr);
                }
            }

            // 5. Gérer le nouveau fichier s'il est présent
            if (file != null && !file.isEmpty()) {
                String newFileName = fileStorageService.storeFile(file);
                document.setCheminFichierOriginal(newFileName);
                document.setNomFichier(file.getOriginalFilename());
                document.setTypeFichier(file.getContentType());
                document.setTailleFichier(file.getSize());
            }

            // 6. Sauvegarder en base
            document.setUpdatedAt(LocalDateTime.now());
            document.setVersion(document.getVersion() + 1);

            // 🔥 CORRECTION : Sauvegarder le document COMPLET avec tous les champs
            // au lieu de seulement updateDocumentFileName qui ne met à jour que le nom du fichier
            Document saved = documentService.updateDocumentFull(document);

            System.out.println("✅ Document mis à jour avec succès - ID: " + saved.getId());
            System.out.println("✅ STATUT FINAL: " + saved.getEtat());
            System.out.println("========================================");

            return ResponseEntity.ok(ApiResponse.success(saved, "Document mis à jour avec succès"));

        } catch (Exception e) {
            System.err.println("❌ ERREUR LORS DE LA MISE À JOUR DU DOCUMENT:");
            e.printStackTrace();
            return ResponseEntity.status(500)
                    .body(ApiResponse.error("Erreur interne lors de la mise à jour du document : " + e.getMessage(), 500));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteDocument(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {

        documentService.deleteDocument(id, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(null, "Document supprimé avec succès"));
    }

    // ==================== WORKFLOW ====================

    @PostMapping("/{id}/soumettre-workflow")
    public ResponseEntity<ApiResponse<Document>> soumettreWorkflow(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> emailsFournis,
            @AuthenticationPrincipal UserDetails userDetails) {

        Document document = documentService.soumettreWorkflow(id, userDetails.getUsername(), emailsFournis);
        return ResponseEntity.ok(ApiResponse.success(document, "Document soumis avec succès"));
    }

    @PostMapping("/{id}/soumettre")
    public ResponseEntity<ApiResponse<Document>> soumettreApprobation(
            @PathVariable Long id,
            @RequestBody Map<String, Object> request,
            @AuthenticationPrincipal UserDetails userDetails) {

        Long destinataireId = Long.valueOf(request.get("destinataireId").toString());
        String commentaire = (String) request.get("commentaire");

        Document document = documentService.soumettreApprobation(
                id,
                destinataireId,
                commentaire,
                userDetails.getUsername()
        );
        return ResponseEntity.ok(ApiResponse.success(document, "Document soumis pour approbation"));
    }

    @PostMapping("/{id}/approuver")
    public ResponseEntity<ApiResponse<Document>> approuverDocument(
            @PathVariable Long id,
            @RequestBody ApprovalRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {

        Document document = documentService.approuverDocument(
                id,
                userDetails.getUsername(),
                request.getCommentaire(),
                request.getSignature(),
                request.getCachet()
        );
        return ResponseEntity.ok(ApiResponse.success(document, "Document approuvé avec succès"));
    }

    @PostMapping("/{id}/rejeter")
    public ResponseEntity<ApiResponse<Document>> rejeterDocument(
            @PathVariable Long id,
            @RequestBody ApprovalRequest request,
            @AuthenticationPrincipal UserDetails userDetails) {

        Document document = documentService.rejeterDocument(id, userDetails.getUsername(), request.getMotif());
        return ResponseEntity.ok(ApiResponse.success(document, "Document rejeté"));
    }

    @PostMapping("/{id}/valider")
    public ResponseEntity<ApiResponse<Document>> validerDocument(
            @PathVariable Long id,
            @RequestBody Map<String, Object> request,
            @AuthenticationPrincipal UserDetails userDetails) {

        Boolean valide = (Boolean) request.get("valide");
        String commentaire = (String) request.get("commentaire");
        String signature = (String) request.get("signature");

        Document document = documentService.validerDocument(id, valide, commentaire, signature, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(document, valide ? "Document validé" : "Document rejeté"));
    }

    // ==================== SIGNATURE ET CACHET ====================

    @PostMapping("/{id}/signature")
    public ResponseEntity<ApiResponse<Document>> ajouterSignature(
            @PathVariable Long id,
            @RequestBody Map<String, String> request,
            @AuthenticationPrincipal UserDetails userDetails) {

        String signature = request.get("signature");
        String commentaire = request.get("commentaire");
        Document document = documentService.ajouterSignature(id, signature, commentaire, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(document, "Signature ajoutée avec succès"));
    }

    @PostMapping("/{id}/cachet")
    public ResponseEntity<ApiResponse<Document>> ajouterCachet(
            @PathVariable Long id,
            @RequestBody Map<String, String> request,
            @AuthenticationPrincipal UserDetails userDetails) {

        String cachet = request.get("cachet");
        Document document = documentService.ajouterCachet(id, cachet, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(document, "Cachet ajouté avec succès"));
    }

    @GetMapping("/{id}/est-signe")
    public ResponseEntity<ApiResponse<Boolean>> estSigne(@PathVariable Long id) {
        boolean estSigne = documentService.estSigne(id);
        return ResponseEntity.ok(ApiResponse.success(estSigne, "Vérification effectuée"));
    }

    @GetMapping("/{id}/historique-signatures")
    public ResponseEntity<ApiResponse<List<DocumentHistorique>>> getSignatureHistory(@PathVariable Long id) {
        List<DocumentHistorique> historique = documentService.getHistoriqueSignatures(id);
        return ResponseEntity.ok(ApiResponse.success(historique, "Historique récupéré"));
    }

    // ==================== ARCHIVAGE ====================

    @PostMapping("/{id}/archiver")
    public ResponseEntity<ApiResponse<Document>> archiverDocument(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {

        Document document = documentService.archiverDocument(id, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(document, "Document archivé avec succès"));
    }

    // ==================== ARCHIVES ====================

    @GetMapping("/archives")
    public ResponseEntity<ApiResponse<List<Document>>> getAllArchives(
            @AuthenticationPrincipal UserDetails userDetails) {
        List<Document> archives = documentService.getAllArchives(userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(archives, "Archives récupérées avec succès"));
    }

    @GetMapping("/archives/categorie/{categorie}")
    public ResponseEntity<ApiResponse<List<Document>>> getArchivesByCategory(
            @PathVariable String categorie,
            @AuthenticationPrincipal UserDetails userDetails) {
        List<Document> archives = documentService.getArchivesByCategory(categorie, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(archives, "Archives récupérées avec succès"));
    }

    @PostMapping("/archives/upload/{categorie}")
    public ResponseEntity<ApiResponse<Document>> uploadArchiveDocument(
            @PathVariable String categorie,
            @Valid @ModelAttribute DocumentDTO documentDTO,
            @AuthenticationPrincipal UserDetails userDetails) {

        Document document = documentService.uploadArchiveDocument(
                categorie,
                documentDTO,
                userDetails.getUsername()
        );
        return ResponseEntity.ok(ApiResponse.success(document, "Document archivé avec succès"));
    }

    @DeleteMapping("/archives/{id}/permanent")
    public ResponseEntity<ApiResponse<Void>> deleteArchivePermanent(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        documentService.deleteArchivePermanent(id, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(null, "Archive supprimée définitivement"));
    }

    @PostMapping("/archives/{id}/restaurer")
    public ResponseEntity<ApiResponse<Document>> restoreArchive(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {
        Document document = documentService.restoreArchive(id, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(document, "Archive restaurée avec succès"));
    }

    @PostMapping("/archives/{id}/copier-restaurer")
    public ResponseEntity<ApiResponse<Map<String, Object>>> copyAndRestoreArchive(
            @PathVariable Long id,
            @AuthenticationPrincipal UserDetails userDetails) {

        Map<String, Object> result = documentService.copyAndRestoreArchive(id, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(result, "Document restauré avec copie de sauvegarde"));
    }

    @GetMapping("/archives/{categorie}/export")
    public ResponseEntity<Resource> exportArchives(
            @PathVariable String categorie,
            @AuthenticationPrincipal UserDetails userDetails) {

        byte[] exportData = documentService.exportArchives(categorie, userDetails.getUsername());

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "attachment; filename=\"archives_" + categorie + "_" + System.currentTimeMillis() + ".csv\"")
                .body(new ByteArrayResource(exportData));
    }

    @GetMapping("/recherche")
    public ResponseEntity<ApiResponse<List<Document>>> rechercherDocuments(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String categorie,
            @RequestParam(required = false) String statut,
            @RequestParam(required = false, defaultValue = "false") Boolean all,
            @AuthenticationPrincipal UserDetails userDetails) {

        System.out.println("🔍 DocumentController.rechercherDocuments - query: " + query);
        System.out.println("🔍 DocumentController.rechercherDocuments - categorie: " + categorie);
        System.out.println("🔍 DocumentController.rechercherDocuments - statut: " + statut);
        System.out.println("🔍 DocumentController.rechercherDocuments - all: " + all);

        String username = userDetails != null ? userDetails.getUsername() : null;

        // Si le paramètre "all" est true, récupérer TOUS les documents
        if (all != null && all) {
            System.out.println("🔍 Récupération de TOUS les documents (paramètre all=true)");
            List<Document> documents = documentService.rechercherDocuments(query, categorie, statut, null);
            return ResponseEntity.ok(ApiResponse.success(documents, "Tous les documents récupérés"));
        }

        if (userDetails != null) {
            boolean isCoordinateur = userDetails.getAuthorities().stream()
                    .anyMatch(a -> {
                        String role = a.getAuthority().toUpperCase();
                        return role.equals("ROLE_COORDINATEUR") || role.equals("COORDINATEUR") ||
                                role.equals("COORDONATEUR") || role.equals("COORDONNATEUR") || role.equals("COORD");
                    });

            if (isCoordinateur) {
                List<Document> documents = documentService.rechercherDocuments(query, categorie, statut, null);
                return ResponseEntity.ok(ApiResponse.success(documents, "Tous les documents récupérés"));
            }
        }

        // Sinon, récupérer en fonction de l'utilisateur
        List<Document> documents = documentService.rechercherDocuments(query, categorie, statut, username);
        System.out.println("🔍 Documents trouvés: " + (documents != null ? documents.size() : 0));

        return ResponseEntity.ok(ApiResponse.success(documents, "Recherche effectuée avec succès"));
    }

    // ==================== TÉLÉCHARGEMENT ====================

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> downloadDocument(
            @PathVariable Long id,
            @RequestParam(required = false) String filename,
            @AuthenticationPrincipal UserDetails userDetails) {

        Resource resource = fileStorageService.downloadDocument(id);
        String contentType = fileStorageService.getContentType(id);

        String nomFichier = filename != null ? filename : resource.getFilename();

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + nomFichier + "\"")
                .body(resource);
    }

    @GetMapping("/{id}/download-pdf")
    public ResponseEntity<Resource> downloadPdf(@PathVariable Long id) {
        Resource resource = fileStorageService.downloadPdf(id);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"document.pdf\"")
                .body(resource);
    }

    // ==================== SCAN ET EXPORT ====================

    @PostMapping("/{id}/scan")
    public ResponseEntity<ApiResponse<Document>> uploadScan(
            @PathVariable Long id,
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal UserDetails userDetails) {

        Document document = documentService.uploadScan(id, file, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(document, "Scan ajouté avec succès"));
    }

    @PostMapping("/{id}/exporter")
    public ResponseEntity<ApiResponse<String>> exporterDocument(
            @PathVariable Long id,
            @RequestParam String format,
            @AuthenticationPrincipal UserDetails userDetails) {

        String exportPath = documentService.exporterDocument(id, format, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(exportPath, "Document exporté avec succès au format " + format));
    }

    // ==================== HISTORIQUE ====================

    @GetMapping("/{id}/historique")
    public ResponseEntity<ApiResponse<List<DocumentHistorique>>> getHistorique(@PathVariable Long id) {
        List<DocumentHistorique> historique = documentService.getHistorique(id);
        return ResponseEntity.ok(ApiResponse.success(historique, "Historique récupéré avec succès"));
    }
}