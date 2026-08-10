// backend/src/main/java/com/app/document/service/TdrService.java

package com.app.document.service;

import com.app.document.model.Tdr;
import com.app.document.repository.TdrRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import com.app.document.exception.BusinessException;
import com.app.document.model.User;
import com.app.document.repository.UserRepository;

import javax.mail.internet.MimeMessage;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class TdrService {
    private final TdrRepository tdrRepository;
    private final JavaMailSender mailSender;
    private static final String UPLOAD_DIR = "uploads/documents/tdrs";
    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss");
    private final UserRepository userRepository;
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

    // backend/src/main/java/com/app/document/service/TdrService.java

    @Transactional
    public Tdr createTdr(String numero, String titre, String date, String description,
                         String responsable, String signature, String cachet,
                         MultipartFile document, String username) {
        try {
            // 🔥 VÉRIFICATION - Un document est obligatoire
            if (document == null || document.isEmpty()) {
                throw new IllegalArgumentException("Un document est obligatoire pour créer un TDR");
            }

            log.info("Création TDR - numero: {}, titre: {}, document: {}",
                    numero, titre, document.getOriginalFilename());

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

            // 🔥 Sauvegarde du document
            String documentUrl = saveDocument(document);
            tdr.setDocumentUrl(documentUrl);
            log.info("📁 Document sauvegardé: {}", documentUrl);

            Tdr saved = tdrRepository.save(tdr);
            log.info("✅ TDR créé avec succès - ID: {}, DocumentUrl: {}", saved.getId(), saved.getDocumentUrl());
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

    // backend/src/main/java/com/app/document/service/TdrService.java

// Modifiez la méthode soumettreAvecDestinataires pour gérer correctement les emails manquants :

    @Transactional
    public Tdr soumettreAvecDestinataires(Long id, List<String> destinataires) {
        try {
            Tdr tdr = getTdrById(id);

            if (tdr.getStatut() != Tdr.StatutTdr.SIGNE) {
                throw new RuntimeException("Seuls les TDR signés peuvent être soumis");
            }

            // 🔥 RECHERCHE DES EMAILS - ACCEPTE NOMS OU EMAILS
            Map<String, String> emailsTrouves = new HashMap<>();
            Map<String, String> emailsManquants = new HashMap<>();

            int index = 0;
            for (String destinataire : destinataires) {
                if (destinataire == null || destinataire.trim().isEmpty()) continue;

                String cleanedDestinataire = destinataire.trim().replaceAll("\\s+", " ");
                String email = null;
                User user = null;

                // 🔥 VÉRIFIER SI C'EST DÉJÀ UN EMAIL
                if (cleanedDestinataire.contains("@") && cleanedDestinataire.contains(".")) {
                    email = cleanedDestinataire;
                    log.info("✅ Email direct fourni: {}", email);
                } else {
                    // 🔥 C'est un nom → Rechercher dans la base
                    String[] parts = cleanedDestinataire.split(" ");
                    String nom = null;
                    String prenom = null;

                    if (parts.length >= 2) {
                        nom = parts[0].trim();
                        prenom = parts[1].trim();
                        log.info("🔍 Recherche utilisateur - NOM: {}, Prénom: {}", nom, prenom);
                    } else {
                        nom = cleanedDestinataire;
                        log.info("🔍 Recherche utilisateur par nom seul: {}", nom);
                    }

                    if (nom != null && prenom != null) {
                        user = userRepository.findByNomAndPrenom(nom, prenom).orElse(null);

                        if (user == null) {
                            List<User> usersByNom = userRepository.findByNom(nom);
                            if (!usersByNom.isEmpty()) {
                                for (User u : usersByNom) {
                                    if (u.getPrenom() != null && u.getPrenom().equalsIgnoreCase(prenom)) {
                                        user = u;
                                        break;
                                    }
                                }
                                if (user == null) {
                                    user = usersByNom.get(0);
                                    log.warn("⚠️ Utilisateur trouvé par nom uniquement: {}", user.getUsername());
                                }
                            }
                        }
                    } else if (nom != null) {
                        List<User> usersByNom = userRepository.findByNom(nom);
                        if (!usersByNom.isEmpty()) {
                            user = usersByNom.get(0);
                            log.warn("⚠️ Utilisateur trouvé par nom uniquement: {}", user.getUsername());
                        }
                    }

                    if (user != null) {
                        email = user.getEmail();
                        log.info("✅ Email trouvé pour {}: {}", cleanedDestinataire, email);
                    }
                }

                if (email != null && !email.isEmpty()) {
                    emailsTrouves.put("destinataire_" + index, email);
                } else {
                    log.warn("❌ Aucun email pour: {}", cleanedDestinataire);
                    emailsManquants.put("destinataire_" + index, "Destinataire: " + cleanedDestinataire);
                }
                index++;
            }

            // 🔥 SI DES EMAILS SONT MANQUANTS
            if (!emailsManquants.isEmpty()) {
                log.warn("⚠️ Emails manquants: {}", emailsManquants);
                BusinessException ex = new BusinessException("EMAILS_MANQUANTS");
                ex.setData(emailsManquants);
                // 🔥 CRUCIAL : Ne pas envoyer les emails si des emails sont manquants
                // On attend que l'utilisateur les saisisse
                throw ex;
            }

            if (emailsTrouves.isEmpty()) {
                throw new RuntimeException("Aucun destinataire valide trouvé");
            }

            // 🔥 ENVOI DES EMAILS UNIQUEMENT SI TOUS LES EMAILS SONT TROUVÉS
            // ... (le reste du code pour envoyer les emails)

            // Récupérer le fichier du TDR
            File fichierJoint = null;
            String documentUrl = tdr.getDocumentUrl();

            log.info("📁 Recherche du fichier TDR - URL stockée: {}", documentUrl);

            if (documentUrl != null && !documentUrl.isEmpty()) {
                String fileName = documentUrl;
                if (documentUrl.contains("/")) {
                    fileName = documentUrl.substring(documentUrl.lastIndexOf("/") + 1);
                }

                Path[] possiblePaths = {
                        Paths.get("uploads/documents/tdrs/", fileName),
                        Paths.get("uploads/documents/", fileName),
                        Paths.get(System.getProperty("user.dir"), "uploads/documents/tdrs/", fileName),
                        Paths.get(System.getProperty("user.dir"), "uploads/documents/", fileName),
                        Paths.get(fileName)
                };

                for (Path path : possiblePaths) {
                    if (Files.exists(path)) {
                        fichierJoint = path.toFile();
                        log.info("✅ Fichier TDR trouvé à: {}", path.toAbsolutePath());
                        break;
                    }
                }

                if (fichierJoint == null) {
                    log.warn("⚠️ Fichier TDR non trouvé pour l'ID: {}", id);
                }
            }

            final File attachmentFile = fichierJoint;
            int emailsEnvoyes = 0;

            // 🔥 ENVOI DES EMAILS
            for (Map.Entry<String, String> entry : emailsTrouves.entrySet()) {
                String email = entry.getValue();

                try {
                    log.info("📧 Envoi de l'email à: {}", email);

                    MimeMessage msg = mailSender.createMimeMessage();
                    MimeMessageHelper helper = new MimeMessageHelper(msg, true, "UTF-8");

                    helper.setTo(email);
                    helper.setSubject("Termes De Référence (TDR) - " + tdr.getNumero());

                    String messageBody = "Bonjour Madame/Monsieur,\n\n"
                            + "Un TDR (Termes de Référence) vous a été soumis.\n"
                            + (attachmentFile != null && attachmentFile.exists()
                            ? "Vous trouverez le document en pièce jointe."
                            : "Le document est disponible sur la plateforme.")
                            + "\n\n"
                            + "Référence : " + tdr.getNumero() + "\n"
                            + "Titre     : " + tdr.getTitre() + "\n"
                            + "Date      : " + tdr.getDate() + "\n\n"
                            + "Bonne réception,\n"
                            + "PNLP TOGO";

                    helper.setText(messageBody);

                    if (attachmentFile != null && attachmentFile.exists()) {
                        String attachmentName = "TDR_" + tdr.getNumero() + ".pdf";
                        helper.addAttachment(attachmentName, attachmentFile);
                        log.info("📎 Pièce jointe ajoutée pour {}", email);
                    }

                    mailSender.send(msg);
                    emailsEnvoyes++;
                    log.info("✅ Email envoyé avec succès à {}", email);

                } catch (Exception e) {
                    log.error("❌ Erreur envoi email à {}: {}", email, e.getMessage());
                }
            }

            // Mettre à jour le statut du TDR
            tdr.setStatut(Tdr.StatutTdr.CLOTURE);
            Tdr saved = tdrRepository.save(tdr);

            log.info("✅ TDR soumis aux destinataires - ID: {}, Emails envoyés: {}/{}",
                    saved.getId(), emailsEnvoyes, emailsTrouves.size());
            return saved;

        } catch (BusinessException e) {
            log.error("❌ Emails manquants", e);
            throw e;
        } catch (Exception e) {
            log.error("❌ Erreur soumission TDR aux destinataires", e);
            throw new RuntimeException("Erreur lors de la soumission du TDR: " + e.getMessage());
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