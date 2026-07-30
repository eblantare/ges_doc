package com.app.document.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import com.app.document.model.*;
import com.app.document.dto.DocumentDTO;
import com.app.document.repository.DocumentRepository;
import com.app.document.repository.UserRepository;
import com.app.document.exception.ResourceNotFoundException;
import com.app.document.exception.BusinessException;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;
    private final AuditService auditService;
    private final WorkflowService workflowService;

    /**
     * Création d'un nouveau document
     */
    public Document creerDocument(DocumentDTO documentDTO, String username) {
        log.info("Création d'un nouveau document par {}", username);

        User createur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        Document document = new Document();
        document.setReference(genererReference());
        document.setTitre(documentDTO.getTitre());
        document.setDescription(documentDTO.getDescription());
        document.setContenu(documentDTO.getContenu());
        document.setCategorie(documentDTO.getCategorie());
        document.setMotCle(documentDTO.getMotCle());
        document.setCreateur(createur);
        document.setDateCreation(LocalDateTime.now());
        document.setEtat(DocumentEtat.BROUILLON);

        if (documentDTO.getFichier() != null && !documentDTO.getFichier().isEmpty()) {
            String chemin = fileStorageService.stockerFichier(documentDTO.getFichier(), document.getReference());
            document.setCheminFichierOriginal(chemin);
            document.setTypeFichier(documentDTO.getFichier().getContentType());
            document.setTailleFichier(documentDTO.getFichier().getSize());
        }

        Document saved = documentRepository.save(document);
        auditService.enregistrerAction(createur, "CREATION_DOCUMENT", saved.getId(),
                "Document créé: " + saved.getTitre());

        return saved;
    }

    /**
     * Récupérer un document par son ID
     */
    @Transactional(readOnly = true)
    public Document getDocumentById(Long id) {
        return documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));
    }
    /**
     * Mettre à jour un document
     */
    @Transactional
    public Document updateDocument(Long id, DocumentDTO documentDTO, String username) {
        User utilisateur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé avec l'id: " + id));

        System.out.println("========================================");
        System.out.println("📤 updateDocument - ID: " + id);
        System.out.println("📤 Statut reçu du frontend: '" + documentDTO.getEtat() + "'");
        System.out.println("📤 Statut actuel du document: " + document.getEtat());
        System.out.println("========================================");

        // Mettre à jour les champs
        if (documentDTO.getTitre() != null) {
            document.setTitre(documentDTO.getTitre());
        }
        if (documentDTO.getDescription() != null) {
            document.setDescription(documentDTO.getDescription());
        }
        if (documentDTO.getContenu() != null) {
            document.setContenu(documentDTO.getContenu());
        }
        if (documentDTO.getCategorie() != null) {
            document.setCategorie(documentDTO.getCategorie());
        }
        if (documentDTO.getMotCle() != null) {
            document.setMotCle(documentDTO.getMotCle());
        }
        if (documentDTO.getReference() != null) {
            document.setReference(documentDTO.getReference());
        }

        // 🔥 MISE À JOUR DU STATUT - CRITIQUE
        if (documentDTO.getEtat() != null && !documentDTO.getEtat().isEmpty()) {
            try {
                String etatStr = documentDTO.getEtat().toUpperCase().trim();
                System.out.println("📊 Conversion du statut: '" + documentDTO.getEtat() + "' -> '" + etatStr + "'");

                // 🔥 Vérifier que le statut existe dans l'énumération
                DocumentEtat etat = DocumentEtat.valueOf(etatStr);
                document.setEtat(etat);
                System.out.println("✅ Statut mis à jour : " + etat);
            } catch (IllegalArgumentException e) {
                System.err.println("⚠️ Statut invalide: " + documentDTO.getEtat() + " - Erreur: " + e.getMessage());
                // Ne pas bloquer la mise à jour si le statut est invalide
            }
        } else {
            System.out.println("⚠️ Aucun statut reçu dans la requête");
        }

        // Gestion du fichier
        if (documentDTO.getFichier() != null && !documentDTO.getFichier().isEmpty()) {
            String cheminFichier = fileStorageService.storeFile(documentDTO.getFichier());
            document.setCheminFichierOriginal(cheminFichier);
        }

        document.setUpdatedAt(LocalDateTime.now());
        document.setVersion(document.getVersion() + 1);

        Document saved = documentRepository.save(document);
        System.out.println("✅ Document mis à jour - NOUVEAU STATUT: " + saved.getEtat());
        System.out.println("========================================");

        return saved;
    }

    /**
     * Supprimer un document (brouillon uniquement)
     */
    public void deleteDocument(Long id, String username) {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

        if (document.getEtat() != DocumentEtat.BROUILLON) {
            throw new BusinessException("Seuls les documents en brouillon peuvent être supprimés");
        }

        fileStorageService.deleteDocumentFiles(document);
        documentRepository.delete(document);

        User utilisateur = userRepository.findByUsername(username).orElseThrow();
        auditService.enregistrerAction(utilisateur, "SUPPRESSION_DOCUMENT", id,
                "Document supprimé: " + document.getTitre());
    }

    /**
     * Soumettre un document au workflow
     */
    @Transactional
    public Document soumettreWorkflow(Long documentId, String username) {
        Document document = documentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

        if (document.getEtat() != DocumentEtat.BROUILLON) {
            throw new BusinessException("Seuls les documents en brouillon peuvent être soumis");
        }

        User createur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        workflowService.demarrerWorkflow(document, createur);
        document.setEtat(DocumentEtat.EN_COURS);
        Document saved = documentRepository.save(document);

        auditService.enregistrerAction(createur, "SOUMISSION_WORKFLOW", documentId,
                "Document soumis au workflow d'approbation");

        return saved;
    }

    /**
     * Soumission au supérieur hiérarchique
     */
    @Transactional
    public Document soumettreApprobation(Long documentId, Long destinataireId, String commentaire, String username) {
        log.info("=== SOUMISSION APPROBATION ===");
        log.info("Document ID: {}, Destinataire ID: {}, Utilisateur: {}", documentId, destinataireId, username);

        Document document = documentRepository.findById(documentId)
                .orElseThrow(() -> {
                    log.error("Document non trouvé: {}", documentId);
                    return new ResourceNotFoundException("Document non trouvé");
                });

        log.info("Document trouvé - Titre: {}, Etat: {}", document.getTitre(), document.getEtat());

        User utilisateur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        User destinataire = userRepository.findById(destinataireId)
                .orElseThrow(() -> new ResourceNotFoundException("Destinataire non trouvé"));

        // Vérifier l'état du document
        if (document.getEtat() != DocumentEtat.BROUILLON) {
            log.error("Document non en brouillon. Etat actuel: {}", document.getEtat());
            throw new BusinessException("Seuls les documents en brouillon peuvent être soumis");
        }

        // Vérifier que le destinataire a le droit de recevoir des documents
        boolean hasRight = destinataire.getRoles().stream()
                .anyMatch(r -> r.getName().equals("ROLE_CHEF") ||
                        r.getName().equals("ROLE_DIRECTEUR") ||
                        r.getName().equals("ROLE_ADMIN"));

        if (!hasRight) {
            log.error("Le destinataire {} n'a pas les droits d'approbation", destinataire.getUsername());
            throw new BusinessException("Le destinataire sélectionné n'a pas les droits pour approuver des documents");
        }

        // Mettre à jour le document
        document.setEtat(DocumentEtat.EN_ATTENTE_CHEF);
        document.setApprobateurN1(destinataire);
        document.setCommentaireN1(commentaire);
        document.setUpdatedAt(LocalDateTime.now());

        Document saved = documentRepository.save(document);

        auditService.enregistrerAction(utilisateur, "SOUMISSION_DOCUMENT", documentId,
                "Document soumis à " + destinataire.getNom() + " " + destinataire.getPrenom() +
                        (commentaire != null ? " - Commentaire: " + commentaire : ""));

        log.info("Document soumis avec succès - ID: {}, Nouvel état: {}", saved.getId(), saved.getEtat());
        log.info("=== FIN SOUMISSION APPROBATION ===");

        return saved;
    }

    /**
     * Approbation d'un document
     */
    public Document approuverDocument(Long documentId, String username, String commentaire,
                                      String signature, String cachet) {
        Document document = documentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

        User approbateur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        if (document.getEtat() == DocumentEtat.EN_ATTENTE_CHEF) {
            document.setEtat(DocumentEtat.EN_ATTENTE_DIRECTEUR);
            document.setApprobateurN1(approbateur);
            document.setDateApprobationN1(LocalDateTime.now());
            document.setCommentaireN1(commentaire);
        } else if (document.getEtat() == DocumentEtat.EN_ATTENTE_DIRECTEUR) {
            document.setEtat(DocumentEtat.VALIDE);
            document.setApprobateurN2(approbateur);
            document.setDateApprobationN2(LocalDateTime.now());
            document.setCommentaireN2(commentaire);
            document.setSignatureElectronique(signature);
            document.setCachetAppose(cachet);
            document.setDateSignature(LocalDateTime.now());
            fileStorageService.genererPdfAvecCachet(document);
        } else {
            throw new BusinessException("Document non en attente d'approbation");
        }

        Document saved = documentRepository.save(document);

        auditService.enregistrerAction(approbateur, "APPROBATION_DOCUMENT", documentId,
                "Document approuvé avec commentaire: " + commentaire);

        return saved;
    }

    /**
     * Rejet d'un document
     */
    public Document rejeterDocument(Long documentId, String username, String motif) {
        Document document = documentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

        User approbateur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        if (document.getEtat() == DocumentEtat.EN_ATTENTE_CHEF) {
            document.setEtat(DocumentEtat.REJETE_CHEF);
            document.setCommentaireN1(motif);
        } else if (document.getEtat() == DocumentEtat.EN_ATTENTE_DIRECTEUR) {
            document.setEtat(DocumentEtat.REJETE_DIRECTEUR);
            document.setCommentaireN2(motif);
        } else {
            throw new BusinessException("Document non en attente d'approbation");
        }

        Document saved = documentRepository.save(document);

        auditService.enregistrerAction(approbateur, "REJET_DOCUMENT", documentId,
                "Document rejeté: " + motif);

        return saved;
    }

    /**
     * Archivage d'un document validé
     */
    public Document archiverDocument(Long documentId, String username) {
        Document document = documentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

        if (document.getEtat() != DocumentEtat.VALIDE) {
            throw new BusinessException("Seuls les documents validés peuvent être archivés");
        }

        User archiveur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        document.setEtat(DocumentEtat.ARCHIVE);
        document.setArchiveur(archiveur);
        document.setDateArchivage(LocalDateTime.now());

        Document saved = documentRepository.save(document);

        auditService.enregistrerAction(archiveur, "ARCHIVAGE_DOCUMENT", documentId,
                "Document archivé");

        return saved;
    }

    /**
     * Uploader un scan de document
     */
    public Document uploadScan(Long id, MultipartFile file, String username) {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

        String cheminScan = fileStorageService.stockerScan(file, document.getReference());
        document.setCheminScan(cheminScan);
        document.setUpdatedAt(LocalDateTime.now());

        User utilisateur = userRepository.findByUsername(username).orElseThrow();
        auditService.enregistrerAction(utilisateur, "UPLOAD_SCAN", id,
                "Scan ajouté au document: " + document.getTitre());

        return documentRepository.save(document);
    }

    /**
     * Exporter un document dans différents formats
     */
    public String exporterDocument(Long id, String format, String username) {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

        String exportPath = fileStorageService.exporterDocument(document, format);

        User utilisateur = userRepository.findByUsername(username).orElseThrow();
        auditService.enregistrerAction(utilisateur, "EXPORT_DOCUMENT", id,
                "Document exporté en " + format + ": " + document.getTitre());

        return exportPath;
    }

    /**
     * Ajouter une signature électronique
     */
//    public Document ajouterSignature(Long id, String signature, String username) {
//        Document document = documentRepository.findById(id)
//                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));
//
//        if (document.getEtat() != DocumentEtat.VALIDE) {
//            throw new BusinessException("Seuls les documents validés peuvent être signés");
//        }
//
//        document.setSignatureElectronique(signature);
//        document.setDateSignature(LocalDateTime.now());
//        document.setUpdatedAt(LocalDateTime.now());
//
//        User utilisateur = userRepository.findByUsername(username).orElseThrow();
//        auditService.enregistrerAction(utilisateur, "SIGNATURE_DOCUMENT", id,
//                "Signature ajoutée au document: " + document.getTitre());
//
//        fileStorageService.genererPdfAvecCachet(document);
//
//        return documentRepository.save(document);
//    }

    /**
     * Ajouter un cachet
     */
    @Transactional
    public Document ajouterCachet(Long id, String cachet, String username) {
        log.info("=== AJOUT CACHET ===");
        log.info("Document ID: {}, Utilisateur: {}", id, username);

        Document document = documentRepository.findById(id)
                .orElseThrow(() -> {
                    log.error("Document non trouvé: {}", id);
                    return new ResourceNotFoundException("Document non trouvé");
                });

        log.info("Document trouvé - Titre: {}, Etat: {}", document.getTitre(), document.getEtat());

        if (document.getEtat() != DocumentEtat.VALIDE) {
            log.error("Document non validé. Etat actuel: {}", document.getEtat());
            throw new BusinessException("Seuls les documents validés peuvent recevoir un cachet");
        }

        if (document.getCachetAppose() != null) {
            log.warn("Un cachet a déjà été apposé sur ce document");
            throw new BusinessException("Un cachet a déjà été apposé sur ce document");
        }

        document.setCachetAppose(cachet);
        document.setUpdatedAt(LocalDateTime.now());

        User utilisateur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        try {
            fileStorageService.genererPdfAvecCachet(document);
            log.info("PDF avec cachet généré avec succès");
        } catch (Exception e) {
            log.error("Erreur lors de la génération du PDF avec cachet", e);
            // Continue même si le PDF ne peut pas être généré
        }

        Document saved = documentRepository.save(document);

        auditService.enregistrerAction(utilisateur, "CACHET_DOCUMENT", id,
                "Cachet ajouté au document: " + document.getTitre());

        log.info("Cachet ajouté avec succès au document {}", id);
        log.info("=== FIN AJOUT CACHET ===");

        return saved;
    }

    /**
     * Récupérer l'historique d'un document
     */
    @Transactional(readOnly = true)
    public List<DocumentHistorique> getHistorique(Long id) {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));
        return document.getHistorique().stream().toList();
    }

    /**
     * Recherche de documents par critères
     */
    @Transactional(readOnly = true)
    public List<Document> rechercherDocuments(String titre, String categorie, String etat, String username) {
        System.out.println("🔍 rechercherDocuments - username: " + username);

        // Si username est null → récupérer TOUS les documents
        if (username == null) {
            return getDocumentsWithoutUserFilter(titre, categorie, etat);
        }

        // Récupérer l'utilisateur
        User utilisateur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé: " + username));

        System.out.println("🔍 Utilisateur: " + username + ", Rôles: " + utilisateur.getRoles());

        // 🔥 DÉTERMINER LE RÔLE DE L'UTILISATEUR
        String roleName = utilisateur.getRoles().stream()
                .map(r -> r.getName().toUpperCase())
                .findFirst()
                .orElse("");

        System.out.println("🔍 Rôle principal: " + roleName);

        // 👑 COORDONATEUR - Voit TOUS les documents
        if (roleName.equals("ROLE_COORDINATEUR") ||
                roleName.equals("COORDINATEUR") ||
                roleName.equals("COORDONATEUR") ||
                roleName.equals("COORDONNATEUR") ||
                roleName.equals("COORD")) {
            System.out.println("👑 Coordinateur - Récupération de TOUS les documents");
            return getDocumentsWithoutUserFilter(titre, categorie, etat);
        }

        // 👨‍💼 DIRECTEUR - Voit TOUS les documents
        if (roleName.equals("ROLE_DIRECTEUR") ||
                roleName.equals("DIRECTEUR") ||
                roleName.equals("DIR")) {
            System.out.println("👨‍💼 Directeur - Récupération de TOUS les documents");
            return getDocumentsWithoutUserFilter(titre, categorie, etat);
        }

        // 👨‍💼 CHEF_SERVICE - Voit TOUS les documents
        if (roleName.equals("ROLE_CHEF_SERVICE") ||
                roleName.equals("CHEF_SERVICE") ||
                roleName.equals("CHEF")) {
            System.out.println("👨‍💼 Chef de service - Récupération de TOUS les documents");
            return getDocumentsWithoutUserFilter(titre, categorie, etat);
        }

        // 📋 SECRETAIRE - Voit ses propres documents
        if (roleName.equals("ROLE_SECRETAIRE") ||
                roleName.equals("SECRETAIRE") ||
                roleName.equals("SECR") ||
                roleName.equals("ROLE_SECRETARIAT") ||
                roleName.equals("SECRETARIAT")) {
            System.out.println("📋 Secrétaire - Récupération de ses documents");
            return getDocumentsForUser(utilisateur, titre, categorie, etat);
        }

        // 🔄 AUTRE RÔLE - Comportement par défaut : voit ses propres documents
        System.out.println("🔄 Autre rôle - Récupération de ses documents");
        return getDocumentsForUser(utilisateur, titre, categorie, etat);
    }

    // Méthode utilitaire pour récupérer les documents sans filtre utilisateur
    private List<Document> getDocumentsWithoutUserFilter(String titre, String categorie, String etat) {
        if (titre != null && !titre.isEmpty()) {
            return documentRepository.findByTitreContaining(titre);
        }
        if (categorie != null && !categorie.isEmpty()) {
            return documentRepository.findByCategorie(categorie);
        }
        if (etat != null && !etat.isEmpty()) {
            return documentRepository.findByEtat(DocumentEtat.valueOf(etat));
        }
        return documentRepository.findAll();
    }

    // Méthode utilitaire pour récupérer les documents d'un utilisateur
    private List<Document> getDocumentsForUser(User utilisateur, String titre, String categorie, String etat) {
        if (titre != null && !titre.isEmpty()) {
            return documentRepository.findByCreateurAndTitreContaining(utilisateur, titre);
        }
        if (categorie != null && !categorie.isEmpty()) {
            return documentRepository.findByCreateurAndCategorie(utilisateur, categorie);
        }
        if (etat != null && !etat.isEmpty()) {
            return documentRepository.findByCreateurAndEtat(utilisateur, DocumentEtat.valueOf(etat));
        }
        return documentRepository.findByCreateur(utilisateur);
    }

    /**
     * Génération d'une référence unique
     */
    private String genererReference() {
        String date = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String random = String.valueOf(System.currentTimeMillis()).substring(8);
        return "DOC-" + date + "-" + random;
    }

    // ==================== MÉTHODES POUR LES ARCHIVES ====================

    /**
     * Récupérer toutes les archives
     */
    @Transactional(readOnly = true)
    public List<Document> getAllArchives(String username) {
        User utilisateur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));
        return documentRepository.findByEtatAndCreateur(DocumentEtat.ARCHIVE, utilisateur);
    }

    /**
     * Récupérer les archives par catégorie
     */
    @Transactional(readOnly = true)
    public List<Document> getArchivesByCategory(String categorie, String username) {
        User utilisateur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));
        return documentRepository.findByEtatAndCategorieAndCreateur(
                DocumentEtat.ARCHIVE, categorie, utilisateur);
    }

    /**
     * Uploader un document dans les archives
     */
    @Transactional
    public Document uploadArchiveDocument(String categorie, DocumentDTO documentDTO, String username) {
        log.info("Upload d'un document dans les archives - Catégorie: {}, Utilisateur: {}", categorie, username);

        User createur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        Document document = new Document();
        document.setReference(genererReference());
        document.setTitre(documentDTO.getTitre());
        document.setDescription(documentDTO.getDescription());
        document.setContenu(documentDTO.getContenu());
        document.setCategorie(categorie);
        document.setMotCle(documentDTO.getMotCle());
        document.setCreateur(createur);
        document.setDateCreation(LocalDateTime.now());
        document.setEtat(DocumentEtat.ARCHIVE);

        if (documentDTO.getFichier() != null && !documentDTO.getFichier().isEmpty()) {
            String chemin = fileStorageService.stockerFichier(documentDTO.getFichier(), document.getReference());
            document.setCheminFichierOriginal(chemin);
            document.setTypeFichier(documentDTO.getFichier().getContentType());
            document.setTailleFichier(documentDTO.getFichier().getSize());
        }

        Document saved = documentRepository.save(document);
        auditService.enregistrerAction(createur, "ARCHIVAGE_DOCUMENT", saved.getId(),
                "Document archivé dans la catégorie: " + categorie);

        log.info("Document archivé avec succès - ID: {}, Référence: {}", saved.getId(), saved.getReference());
        return saved;
    }

    /**
     * Supprimer définitivement une archive
     */
    @Transactional
    public void deleteArchivePermanent(Long id, String username) {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

        if (document.getEtat() != DocumentEtat.ARCHIVE) {
            throw new BusinessException("Seuls les documents archivés peuvent être supprimés définitivement");
        }

        fileStorageService.deleteDocumentFiles(document);
        documentRepository.delete(document);

        User utilisateur = userRepository.findByUsername(username).orElseThrow();
        auditService.enregistrerAction(utilisateur, "SUPPRESSION_DEFINITIVE", id,
                "Document supprimé définitivement: " + document.getTitre());
    }

    /**
     * Restaurer une archive
     */
    @Transactional
    public Document restoreArchive(Long id, String username) {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

        if (document.getEtat() != DocumentEtat.ARCHIVE) {
            throw new BusinessException("Seuls les documents archivés peuvent être restaurés");
        }

        User utilisateur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        document.setEtat(DocumentEtat.VALIDE);
        document.setUpdatedAt(LocalDateTime.now());

        Document saved = documentRepository.save(document);

        auditService.enregistrerAction(utilisateur, "RESTAURATION_DOCUMENT", id,
                "Document restauré: " + document.getTitre());

        return saved;
    }

    /**
     * Exporter les archives d'une catégorie
     */
    public byte[] exportArchives(String categorie, String username) {
        List<Document> archives = getArchivesByCategory(categorie, username);

        StringBuilder csv = new StringBuilder();
        csv.append("Référence;Titre;Description;Date création;Auteur;Mots-clés\n");

        for (Document doc : archives) {
            csv.append(doc.getReference()).append(";")
                    .append(doc.getTitre()).append(";")
                    .append(doc.getDescription() != null ? doc.getDescription().replace(";", ",") : "").append(";")
                    .append(doc.getDateCreation()).append(";")
                    .append(doc.getCreateur().getNom()).append(" ").append(doc.getCreateur().getPrenom()).append(";")
                    .append(doc.getMotCle() != null ? doc.getMotCle() : "").append("\n");
        }

        return csv.toString().getBytes(StandardCharsets.UTF_8);
    }

    /**
     * Restaurer un document avec copie de sauvegarde
     */
    @Transactional
    public Map<String, Object> copyAndRestoreArchive(Long id, String username) {
        log.info("Restauration avec copie du document ID: {} par {}", id, username);

        Document original = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

        if (original.getEtat() != DocumentEtat.ARCHIVE) {
            throw new BusinessException("Seuls les documents archivés peuvent être restaurés");
        }

        User utilisateur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        Document copy = new Document();
        copy.setReference(genererReference());
        copy.setTitre(original.getTitre() + " - COPIE " + LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy")));
        copy.setDescription(original.getDescription());
        copy.setContenu(original.getContenu());
        copy.setCategorie(original.getCategorie());
        copy.setMotCle(original.getMotCle());
        copy.setCreateur(original.getCreateur());
        copy.setDateCreation(original.getDateCreation());
        copy.setEtat(DocumentEtat.ARCHIVE);
        copy.setDateArchivage(LocalDateTime.now());
        copy.setArchiveur(utilisateur);

        if (original.getCheminFichierOriginal() != null) {
            String copyPath = fileStorageService.copierFichier(original.getCheminFichierOriginal(), copy.getReference());
            copy.setCheminFichierOriginal(copyPath);
            copy.setTypeFichier(original.getTypeFichier());
            copy.setTailleFichier(original.getTailleFichier());
        }

        Document savedCopy = documentRepository.save(copy);

        original.setEtat(DocumentEtat.VALIDE);
        original.setUpdatedAt(LocalDateTime.now());
        original.setDateArchivage(null);
        original.setArchiveur(null);

        Document restoredOriginal = documentRepository.save(original);

        auditService.enregistrerAction(utilisateur, "RESTAURATION_AVEC_COPIE", id,
                "Document restauré - Copie sauvegardée dans les archives (ID: " + savedCopy.getId() + ")");

        log.info("Document restauré avec copie - Original: {}, Copie: {}",
                restoredOriginal.getId(), savedCopy.getId());

        Map<String, Object> result = new HashMap<>();
        result.put("original", restoredOriginal);
        result.put("copy", savedCopy);

        return result;
    }

    // ==================== MÉTHODES DE SIGNATURE ====================

    /**
     * Ajouter une signature avec commentaire (Chef ou Directeur)
     */
    @Transactional
    public Document ajouterSignature(Long id, String signature, String commentaire, String username) {
        log.info("=== AJOUT SIGNATURE ===");
        log.info("Document ID: {}, Utilisateur: {}", id, username);

        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

        User signataire = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        log.info("Document trouvé - Titre: {}, Etat: {}", document.getTitre(), document.getEtat());

        if (document.getEtat() == DocumentEtat.EN_ATTENTE_CHEF) {
            document.setSignatureChef(signature);
            document.setDateSignatureChef(LocalDateTime.now());
            document.setCommentaireChef(commentaire);

            if (document.getApprobateurN2() != null) {
                document.setEtat(DocumentEtat.EN_ATTENTE_DIRECTEUR);
                log.info("Document envoyé au Directeur");
            } else {
                document.setEtat(DocumentEtat.VALIDE);
                document.setDateValidation(LocalDateTime.now());
                log.info("Document validé directement (pas de directeur)");
            }

        } else if (document.getEtat() == DocumentEtat.EN_ATTENTE_DIRECTEUR) {
            document.setSignatureDirecteur(signature);
            document.setDateSignatureDirecteur(LocalDateTime.now());
            document.setCommentaireDirecteur(commentaire);
            document.setEtat(DocumentEtat.VALIDE);
            document.setDateValidation(LocalDateTime.now());

            try {
                fileStorageService.genererPdfSigne(document);
                log.info("PDF signé généré avec succès");
            } catch (Exception e) {
                log.error("Erreur lors de la génération du PDF signé", e);
            }

        } else {
            log.error("Document non en attente de signature. Etat actuel: {}", document.getEtat());
            throw new BusinessException("Le document n'est pas en attente de signature");
        }

        Document saved = documentRepository.save(document);

        auditService.enregistrerAction(signataire, "SIGNATURE_DOCUMENT", id,
                "Signature ajoutée par " + signataire.getNom() + " " + signataire.getPrenom());

        log.info("Signature ajoutée avec succès - Nouvel état: {}", saved.getEtat());
        log.info("=== FIN AJOUT SIGNATURE ===");

        return saved;
    }

    /**
     * Valider ou rejeter un document
     */
    @Transactional
    public Document validerDocument(Long id, Boolean valide, String commentaire, String signature, String username) {
        log.info("=== VALIDATION DOCUMENT ===");
        log.info("Document ID: {}, Valide: {}, Utilisateur: {}", id, valide, username);

        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

        User validateur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        if (valide) {
            if (document.getEtat() == DocumentEtat.EN_ATTENTE_CHEF) {
                document.setSignatureChef(signature);
                document.setDateSignatureChef(LocalDateTime.now());
                document.setCommentaireChef(commentaire);

                if (document.getApprobateurN2() != null) {
                    document.setEtat(DocumentEtat.EN_ATTENTE_DIRECTEUR);
                } else {
                    document.setEtat(DocumentEtat.VALIDE);
                    document.setDateValidation(LocalDateTime.now());
                    try {
                        fileStorageService.genererPdfSigne(document);
                    } catch (Exception e) {
                        log.error("Erreur lors de la génération du PDF", e);
                    }
                }

            } else if (document.getEtat() == DocumentEtat.EN_ATTENTE_DIRECTEUR) {
                document.setSignatureDirecteur(signature);
                document.setDateSignatureDirecteur(LocalDateTime.now());
                document.setCommentaireDirecteur(commentaire);
                document.setEtat(DocumentEtat.VALIDE);
                document.setDateValidation(LocalDateTime.now());

                try {
                    fileStorageService.genererPdfSigne(document);
                } catch (Exception e) {
                    log.error("Erreur lors de la génération du PDF", e);
                }
            } else {
                throw new BusinessException("Le document n'est pas en attente de validation");
            }

            auditService.enregistrerAction(validateur, "VALIDATION_DOCUMENT", id,
                    "Document validé par " + validateur.getNom());

        } else {
            document.setEtat(DocumentEtat.REJETE);
            document.setMotifRejet(commentaire);
            document.setDateRejet(LocalDateTime.now());

            auditService.enregistrerAction(validateur, "REJET_DOCUMENT", id,
                    "Document rejeté par " + validateur.getNom() + ": " + commentaire);
        }

        Document saved = documentRepository.save(document);
        log.info("Document validé/rejeté avec succès - Nouvel état: {}", saved.getEtat());
        log.info("=== FIN VALIDATION DOCUMENT ===");

        return saved;
    }

    /**
     * Vérifier si un document est signé
     */
    @Transactional(readOnly = true)
    public boolean estSigne(Long id) {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

        return document.getSignatureElectronique() != null ||
                (document.getSignatureChef() != null && document.getSignatureDirecteur() != null);
    }

    /**
     * Récupérer l'historique des signatures
     */
    @Transactional(readOnly = true)
    public List<DocumentHistorique> getHistoriqueSignatures(Long id) {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

        return document.getHistorique().stream()
                .filter(h -> h.getAction().contains("SIGNATURE") || h.getAction().contains("VALIDATION"))
                .collect(Collectors.toList());
    }
}