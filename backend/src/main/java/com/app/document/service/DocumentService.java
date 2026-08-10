package com.app.document.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.app.document.model.*;
import com.app.document.dto.DocumentDTO;
import com.app.document.repository.DocumentRepository;
import com.app.document.repository.UserRepository;
import com.app.document.exception.ResourceNotFoundException;
import com.app.document.exception.BusinessException;

import javax.mail.internet.MimeMessage;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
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
    private final JavaMailSender mailSender;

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
            log.info("📁 Fichier sauvegardé - Chemin: {}", chemin);
            log.info("📁 Fichier existe? {}", new File(chemin).exists());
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

        if (documentDTO.getTitre() != null) document.setTitre(documentDTO.getTitre());
        if (documentDTO.getDescription() != null) document.setDescription(documentDTO.getDescription());
        if (documentDTO.getContenu() != null) document.setContenu(documentDTO.getContenu());
        if (documentDTO.getCategorie() != null) document.setCategorie(documentDTO.getCategorie());
        if (documentDTO.getMotCle() != null) document.setMotCle(documentDTO.getMotCle());
        if (documentDTO.getReference() != null) document.setReference(documentDTO.getReference());

        if (documentDTO.getEtat() != null && !documentDTO.getEtat().isEmpty()) {
            try {
                String etatStr = documentDTO.getEtat().toUpperCase().trim();
                DocumentEtat etat = DocumentEtat.valueOf(etatStr);
                document.setEtat(etat);
            } catch (IllegalArgumentException e) {
                // Ignorer
            }
        }

        if (documentDTO.getFichier() != null && !documentDTO.getFichier().isEmpty()) {
            String cheminFichier = fileStorageService.storeFile(documentDTO.getFichier());
            document.setCheminFichierOriginal(cheminFichier);
        }

        document.setUpdatedAt(LocalDateTime.now());
        document.setVersion(document.getVersion() + 1);

        Document saved = documentRepository.save(document);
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

// Remplacez toute la méthode soumettreWorkflow par celle-ci :

    @Transactional
    public Document soumettreWorkflow(Long documentId, String username, Map<String, String> emailsFournis) {
        Document document = documentRepository.findById(documentId)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));

        if (document.getEtat() != DocumentEtat.BROUILLON) {
            throw new BusinessException("Seuls les documents en brouillon peuvent être soumis");
        }

        User createur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        // 1️⃣ Récupération des données du JSON
        String contenuJson = document.getContenu();
        String chauffeurNom = null;
        String chauffeurPrenom = null;
        List<String> responsablesList = new ArrayList<>();
        String motif = ""; // 🔥 Motif récupéré du JSON

        try {
            if (contenuJson != null && !contenuJson.isEmpty()) {
                ObjectMapper mapper = new ObjectMapper();
                Map<String, Object> data = mapper.readValue(contenuJson, Map.class);

                if (data.containsKey("chauffeurNom")) chauffeurNom = (String) data.get("chauffeurNom");
                if (data.containsKey("chauffeurPrenom")) chauffeurPrenom = (String) data.get("chauffeurPrenom");

                // 🔥 Récupérer le motif
                if (data.containsKey("motif")) {
                    motif = (String) data.get("motif");
                }

                if (data.containsKey("responsables")) {
                    Object responsablesObj = data.get("responsables");
                    if (responsablesObj instanceof List) {
                        List<String> rawResponsables = (List<String>) responsablesObj;
                        for (String responsable : rawResponsables) {
                            if (responsable != null && !responsable.trim().isEmpty()) {
                                responsablesList.add(responsable.trim());
                            }
                        }
                    }
                }
            }
        } catch (Exception e) {
            log.error("Erreur lors de l'extraction des données du JSON", e);
            throw new BusinessException("Données de la mission invalides");
        }

        if (chauffeurNom == null || chauffeurPrenom == null) {
            throw new BusinessException("Informations du chauffeur manquantes dans le document.");
        }

        // 2️⃣ RECHERCHE DES EMAILS - TOUS LES DESTINATAIRES
        Map<String, String> allEmails = new HashMap<>();
        Map<String, String> emailsManquants = new HashMap<>();

        // --- CHAUFFEUR ---
        String emailChauffeur = null;
        User chauffeur = null;

        log.info("🔍 Recherche chauffeur - NOM: {}, Prénom: {}", chauffeurNom, chauffeurPrenom);

        chauffeur = userRepository.findByNomAndPrenom(chauffeurNom, chauffeurPrenom).orElse(null);

        if (chauffeur == null) {
            List<User> usersByNom = userRepository.findByNom(chauffeurNom);
            if (!usersByNom.isEmpty()) {
                for (User u : usersByNom) {
                    if (u.getPrenom() != null && u.getPrenom().equalsIgnoreCase(chauffeurPrenom)) {
                        chauffeur = u;
                        break;
                    }
                }
                if (chauffeur == null) {
                    chauffeur = usersByNom.get(0);
                    log.warn("⚠️ Chauffeur trouvé par nom uniquement: {}", chauffeur.getUsername());
                }
            }
        }

        if (chauffeur != null) {
            emailChauffeur = chauffeur.getEmail();
            log.info("✅ Email du chauffeur trouvé: {}", emailChauffeur);
            allEmails.put("chauffeur", emailChauffeur);
        } else {
            log.warn("❌ Chauffeur non trouvé: {} {}", chauffeurNom, chauffeurPrenom);
            emailsManquants.put("chauffeur", "Chauffeur (" + chauffeurPrenom + " " + chauffeurNom + ")");
        }

        // --- RESPONSABLES ---
        int index = 0;
        for (String responsable : responsablesList) {
            String emailResponsable = null;
            User respUser = null;

            String cleanedResponsable = responsable.trim().replaceAll("\\s+", " ");
            String[] parts = cleanedResponsable.split(" ");

            String nomResp = null;
            String prenomResp = null;

            if (parts.length >= 2) {
                nomResp = parts[0].trim();
                prenomResp = parts[1].trim();
                log.debug("🔍 Recherche responsable - NOM: {}, Prénom: {}", nomResp, prenomResp);
            } else {
                nomResp = cleanedResponsable;
                prenomResp = null;
            }

            if (nomResp != null && prenomResp != null) {
                respUser = userRepository.findByNomAndPrenom(nomResp, prenomResp).orElse(null);

                if (respUser == null) {
                    List<User> usersByNom = userRepository.findByNom(nomResp);
                    if (!usersByNom.isEmpty()) {
                        for (User u : usersByNom) {
                            if (u.getPrenom() != null && u.getPrenom().equalsIgnoreCase(prenomResp)) {
                                respUser = u;
                                break;
                            }
                        }
                        if (respUser == null) {
                            respUser = usersByNom.get(0);
                            log.warn("⚠️ Responsable trouvé par nom uniquement: {}", respUser.getUsername());
                        }
                    }
                }
            } else if (nomResp != null) {
                List<User> usersByNom = userRepository.findByNom(nomResp);
                if (!usersByNom.isEmpty()) {
                    respUser = usersByNom.get(0);
                    log.warn("⚠️ Responsable trouvé par nom uniquement: {}", respUser.getUsername());
                }
            }

            if (respUser != null) {
                emailResponsable = respUser.getEmail();
                log.info("✅ Email trouvé pour {}: {}", cleanedResponsable, emailResponsable);
                allEmails.put("responsable_" + index, emailResponsable);
            } else {
                log.warn("❌ Aucun utilisateur trouvé pour: {}", cleanedResponsable);
                emailsManquants.put("responsable_" + index, "Responsable: " + cleanedResponsable);
            }
            index++;
        }

        // 3️⃣ Gestion des emails manquants
        if (!emailsManquants.isEmpty()) {
            log.warn("⚠️ Emails manquants: {}", emailsManquants);
            if (emailsFournis == null || emailsFournis.isEmpty()) {
                throw new BusinessException("EMAILS_MANQUANTS", emailsManquants);
            }

            for (Map.Entry<String, String> entry : emailsFournis.entrySet()) {
                if (entry.getValue() != null && !entry.getValue().isEmpty()) {
                    allEmails.put(entry.getKey(), entry.getValue());
                    emailsManquants.remove(entry.getKey());
                }
            }

            if (!emailsManquants.isEmpty()) {
                throw new BusinessException("EMAILS_MANQUANTS", emailsManquants);
            }
        }

        // 4️⃣ RÉSOLUTION DU FICHIER À JOINDRE
        File fichierJoint = null;
        String cheminFichier = document.getCheminFichierOriginal();

        log.info("📁 Recherche du fichier à joindre - Chemin stocké: {}", cheminFichier);

        if (cheminFichier != null && !cheminFichier.isEmpty()) {
            Path[] possiblePaths = {
                    Paths.get(cheminFichier),
                    Paths.get("uploads/documents/", Paths.get(cheminFichier).getFileName().toString()),
                    Paths.get("./uploads/documents/", Paths.get(cheminFichier).getFileName().toString()),
                    Paths.get(System.getProperty("user.dir"), "uploads/documents", Paths.get(cheminFichier).getFileName().toString())
            };

            for (Path p : possiblePaths) {
                File f = p.toFile();
                if (f.exists()) {
                    fichierJoint = f;
                    log.info("✅ Fichier trouvé à: {}", f.getAbsolutePath());
                    break;
                }
            }

            if (fichierJoint == null) {
                String fileName = Paths.get(cheminFichier).getFileName().toString();
                log.warn("⚠️ Fichier non trouvé: {}", fileName);
            }
        } else {
            log.warn("⚠️ Aucun chemin de fichier stocké pour le document ID: {}", document.getId());
        }

        if (fichierJoint == null && document.getNomFichier() != null) {
            Path searchPath = Paths.get("uploads/documents/", document.getNomFichier());
            if (searchPath.toFile().exists()) {
                fichierJoint = searchPath.toFile();
                log.info("✅ Fichier trouvé par nomFichier: {}", searchPath.toAbsolutePath());
            }
        }

        final File attachmentFile = fichierJoint;

        // 5️⃣ ENVOI DES EMAILS
        if (allEmails.isEmpty()) {
            log.warn("⚠️ Aucun email à envoyer !");
        } else {
            log.info("📧 Envoi des emails à {} destinataires", allEmails.size());

            try {
                for (Map.Entry<String, String> entry : allEmails.entrySet()) {
                    String key = entry.getKey();
                    String email = entry.getValue();

                    if (email == null || email.isEmpty()) {
                        log.warn("⚠️ Email vide pour la clé: {}", key);
                        continue;
                    }

                    MimeMessage msg = mailSender.createMimeMessage();
                    MimeMessageHelper helper = new MimeMessageHelper(msg, true, "UTF-8");

                    helper.setTo(email);

                    String destinataireNom = "Mesdames/Messieurs";
                    if (key.equals("chauffeur")) {
                        destinataireNom = chauffeurPrenom + " " + chauffeurNom;
                    } else if (key.startsWith("responsable_")) {
                        int respIndex = Integer.parseInt(key.split("_")[1]);
                        if (respIndex < responsablesList.size()) {
                            destinataireNom = responsablesList.get(respIndex);
                        }
                    }

                    helper.setSubject("Ordre de mission - ");

                    // 🔥 Utiliser le motif extrait du JSON
                    String motifText = (motif != null && !motif.isEmpty()) ? motif : document.getTitre();

                    String messageBody = "Bonjour Mesdames/Messieurs," + destinataireNom + ",\n\n"
                            + "Un ordre de mission vous a été assigné. "
                            + (attachmentFile != null ? "Vous trouverez le document en pièce jointe." : "Le document est disponible sur la plateforme.")
                            + "\n\n"
                            + "Référence : " + document.getReference() + "\n"
                            + "Motif     : " + motifText + "\n\n"
                            + "Bonne réception.,\n"
                            + "PNLP TOGO";

                    helper.setText(messageBody);

                    if (attachmentFile != null) {
                        String attachmentName = document.getReference() + "_ordre_de_mission" + getExtension(attachmentFile.getName());
                        helper.addAttachment(attachmentName, attachmentFile);
                        log.info("📎 Pièce jointe ajoutée pour {}: {}", email, attachmentName);
                    }

                    mailSender.send(msg);
                    log.info("✅ Email envoyé à : {}", email);
                }

            } catch (Exception e) {
                log.error("❌ Erreur lors de l'envoi des emails", e);
            }
        }

        // 6️⃣ Mise à jour du statut
        workflowService.demarrerWorkflow(document, createur);
        document.setEtat(DocumentEtat.SOUMIS);
        Document saved = documentRepository.save(document);

        auditService.enregistrerAction(createur, "SOUMISSION_WORKFLOW", documentId,
                "Document soumis (Statut: SOUMIS)");

        return saved;
    }

    /**
     * Méthode utilitaire : extraire l'extension d'un nom de fichier
     */
    private String getExtension(String filename) {
        if (filename == null || !filename.contains(".")) return ".pdf";
        return filename.substring(filename.lastIndexOf('.'));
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

        if (document.getEtat() != DocumentEtat.BROUILLON) {
            log.error("Document non en brouillon. Etat actuel: {}", document.getEtat());
            throw new BusinessException("Seuls les documents en brouillon peuvent être soumis");
        }

        boolean hasRight = destinataire.getRoles().stream()
                .anyMatch(r -> r.getName().equals("ROLE_CHEF") ||
                        r.getName().equals("ROLE_DIRECTEUR") ||
                        r.getName().equals("ROLE_ADMIN"));

        if (!hasRight) {
            log.error("Le destinataire {} n'a pas les droits d'approbation", destinataire.getUsername());
            throw new BusinessException("Le destinataire sélectionné n'a pas les droits pour approuver des documents");
        }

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
     * Recherche de documents par critères (avec support du paramètre query)
     */
    @Transactional(readOnly = true)
    public List<Document> rechercherDocuments(String query, String categorie, String etat, String username) {
        System.out.println("🔍 rechercherDocuments - query: " + query);
        System.out.println("🔍 rechercherDocuments - categorie: " + categorie);
        System.out.println("🔍 rechercherDocuments - etat: " + etat);
        System.out.println("🔍 rechercherDocuments - username: " + username);

        if (username == null) {
            return getDocumentsWithoutUserFilter(query, categorie, etat);
        }

        User utilisateur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé: " + username));

        String roleName = utilisateur.getRoles().stream()
                .map(r -> r.getName().toUpperCase())
                .findFirst()
                .orElse("");

        if (roleName.equals("ROLE_COORDINATEUR") ||
                roleName.equals("COORDINATEUR") ||
                roleName.equals("COORDONATEUR") ||
                roleName.equals("COORDONNATEUR") ||
                roleName.equals("COORD") ||
                roleName.equals("ROLE_ADMIN") ||
                roleName.equals("ADMIN")) {
            System.out.println("👑 Coordinateur/Admin - Récupération de TOUS les documents");
            return getDocumentsWithoutUserFilter(query, categorie, etat);
        }

        System.out.println("📋 Autre rôle - Récupération de ses documents");
        return getDocumentsForUser(utilisateur, query, categorie, etat);
    }

    private List<Document> getDocumentsWithoutUserFilter(String query, String categorie, String etat) {
        if (query != null && !query.isEmpty()) {
            return documentRepository.findByTitreContaining(query);
        }
        if (categorie != null && !categorie.isEmpty()) {
            return documentRepository.findByCategorie(categorie);
        }
        if (etat != null && !etat.isEmpty()) {
            try {
                return documentRepository.findByEtat(DocumentEtat.valueOf(etat));
            } catch (IllegalArgumentException e) {
                // Ignorer
            }
        }
        return documentRepository.findAll();
    }

    private List<Document> getDocumentsForUser(User utilisateur, String query, String categorie, String etat) {
        if (query != null && !query.isEmpty()) {
            return documentRepository.findByCreateurAndTitreContaining(utilisateur, query);
        }
        if (categorie != null && !categorie.isEmpty()) {
            return documentRepository.findByCreateurAndCategorie(utilisateur, categorie);
        }
        if (etat != null && !etat.isEmpty()) {
            try {
                return documentRepository.findByCreateurAndEtat(utilisateur, DocumentEtat.valueOf(etat));
            } catch (IllegalArgumentException e) {
                // Ignorer
            }
        }
        return documentRepository.findByCreateur(utilisateur);
    }

    /**
     * Mettre à jour le nom du fichier
     */
    @Transactional
    public Document updateDocumentFileName(Long id, String nomFichier) {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé avec l'id: " + id));
        document.setNomFichier(nomFichier);
        return documentRepository.save(document);
    }

    /**
     * Mettre à jour le contenu du document
     */
    @Transactional
    public Document updateDocumentContenu(Long id, String contenu) {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé avec l'id: " + id));
        document.setContenu(contenu);
        return documentRepository.save(document);
    }

    /**
     * Mettre à jour la référence du document
     */
    @Transactional
    public Document updateDocumentReference(Long id, String reference) {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé avec l'id: " + id));
        document.setReference(reference);
        return documentRepository.save(document);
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

    @Transactional(readOnly = true)
    public List<Document> getAllArchives(String username) {
        User utilisateur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));
        return documentRepository.findByEtatAndCreateur(DocumentEtat.ARCHIVE, utilisateur);
    }

    @Transactional(readOnly = true)
    public List<Document> getArchivesByCategory(String categorie, String username) {
        User utilisateur = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));
        return documentRepository.findByEtatAndCategorieAndCreateur(
                DocumentEtat.ARCHIVE, categorie, utilisateur);
    }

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

    @Transactional(readOnly = true)
    public boolean estSigne(Long id) {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));
        return document.getSignatureElectronique() != null ||
                (document.getSignatureChef() != null && document.getSignatureDirecteur() != null);
    }

    @Transactional(readOnly = true)
    public List<DocumentHistorique> getHistoriqueSignatures(Long id) {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Document non trouvé"));
        return document.getHistorique().stream()
                .filter(h -> h.getAction().contains("SIGNATURE") || h.getAction().contains("VALIDATION"))
                .collect(Collectors.toList());
    }
}