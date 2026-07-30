package com.app.document.controller;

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
import jakarta.validation.Valid;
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

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Document>> getDocumentById(@PathVariable Long id) {
        Document document = documentService.getDocumentById(id);
        return ResponseEntity.ok(ApiResponse.success(document, "Document récupéré avec succès"));
    }

    @PutMapping(value = "/{id}", consumes = {MediaType.MULTIPART_FORM_DATA_VALUE})
    public ResponseEntity<ApiResponse<Document>> updateDocument(
            @PathVariable Long id,
            @Valid @ModelAttribute DocumentDTO documentDTO,
            @AuthenticationPrincipal UserDetails userDetails) {

        System.out.println("========================================");
        System.out.println("📤 UPDATE DOCUMENT - ID: " + id);
        System.out.println("📤 Titre reçu: " + documentDTO.getTitre());
        System.out.println("📤 STATUT REÇU: '" + documentDTO.getEtat() + "'");
        System.out.println("📤 Catégorie: " + documentDTO.getCategorie());
        System.out.println("========================================");

        Document document = documentService.updateDocument(id, documentDTO, userDetails.getUsername());

        System.out.println("✅ Document mis à jour - STATUT FINAL: " + document.getEtat());
        System.out.println("========================================");

        return ResponseEntity.ok(ApiResponse.success(document, "Document mis à jour avec succès"));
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
            @AuthenticationPrincipal UserDetails userDetails) {

        Document document = documentService.soumettreWorkflow(id, userDetails.getUsername());
        return ResponseEntity.ok(ApiResponse.success(document, "Document soumis au workflow"));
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
            @RequestParam(required = false) String titre,
            @RequestParam(required = false) String categorie,
            @RequestParam(required = false) String etat,
            @RequestParam(required = false, defaultValue = "false") Boolean all,
            @AuthenticationPrincipal UserDetails userDetails) {

        System.out.println("🔍 DocumentController.rechercherDocuments - all: " + all);
        System.out.println("🔍 DocumentController.rechercherDocuments - user: " + (userDetails != null ? userDetails.getUsername() : "null"));

        String username = userDetails != null ? userDetails.getUsername() : null;

        // Si le paramètre "all" est true, récupérer TOUS les documents
        if (all != null && all) {
            System.out.println("🔍 Récupération de TOUS les documents (paramètre all=true)");
            List<Document> documents = documentService.rechercherDocuments(titre, categorie, etat, null);
            System.out.println("🔍 Documents trouvés: " + (documents != null ? documents.size() : 0));
            return ResponseEntity.ok(ApiResponse.success(documents, "Tous les documents récupérés"));
        }

        // Vérifier si l'utilisateur est coordinateur
        if (userDetails != null) {
            boolean isCoordinateur = userDetails.getAuthorities().stream()
                    .anyMatch(a -> {
                        String role = a.getAuthority().toUpperCase();
                        return role.equals("ROLE_COORDINATEUR") ||
                                role.equals("COORDINATEUR") ||
                                role.equals("COORDONATEUR") ||    // ⚠️ AJOUTÉ
                                role.equals("COORDONNATEUR") ||   // ⚠️ AJOUTÉ
                                role.equals("COORD");
                    });

            if (isCoordinateur) {
                System.out.println("🔍 Coordinateur détecté - Récupération de TOUS les documents");
                List<Document> documents = documentService.rechercherDocuments(titre, categorie, etat, null);
                System.out.println("🔍 Documents trouvés: " + (documents != null ? documents.size() : 0));
                return ResponseEntity.ok(ApiResponse.success(documents, "Tous les documents récupérés"));
            }
        }

        // Sinon, récupérer en fonction de l'utilisateur
        List<Document> documents = documentService.rechercherDocuments(titre, categorie, etat, username);
        System.out.println("🔍 Documents trouvés pour " + username + ": " + (documents != null ? documents.size() : 0));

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

        // 🔥 Utiliser le nom original s'il est fourni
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