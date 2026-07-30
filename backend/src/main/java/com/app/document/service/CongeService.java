package com.app.document.service;

import com.app.document.model.Conge;
import com.app.document.repository.CongeRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class CongeService {
    private final CongeRepository congeRepository;

    public List<Conge> getAllConges(String search, String statut, String nature,
                                    LocalDateTime dateDebut, LocalDateTime dateFin) {
        try {
            // Récupérer les congés avec recherche sur nom/prenom/matricule
            List<Conge> conges = congeRepository.searchConges(search);

            // Appliquer les filtres supplémentaires en mémoire (Java)
            if (statut != null && !statut.isEmpty()) {
                conges = conges.stream()
                        .filter(c -> statut.equals(c.getStatut()))
                        .collect(Collectors.toList());
            }

            if (nature != null && !nature.isEmpty()) {
                conges = conges.stream()
                        .filter(c -> nature.equals(c.getNature()))
                        .collect(Collectors.toList());
            }

            if (dateDebut != null) {
                conges = conges.stream()
                        .filter(c -> c.getDateDebut() != null && !c.getDateDebut().isBefore(dateDebut))
                        .collect(Collectors.toList());
            }

            if (dateFin != null) {
                conges = conges.stream()
                        .filter(c -> c.getDateFin() != null && !c.getDateFin().isAfter(dateFin))
                        .collect(Collectors.toList());
            }

            log.info("Nombre de congés récupérés: {}", conges.size());
            return conges;
        } catch (Exception e) {
            log.error("Erreur lors de la récupération des congés", e);
            return List.of();
        }
    }

    public Conge getCongeById(Long id) {
        return congeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Congé non trouvé avec l'ID: " + id));
    }

    @Transactional
    public Conge createConge(Conge conge) {
        try {
            log.info("Création d'un congé pour: {} {}", conge.getPrenom(), conge.getNom());

            if (conge.getDateDemande() == null) {
                conge.setDateDemande(LocalDateTime.now());
            }
            if (conge.getStatut() == null || conge.getStatut().isEmpty()) {
                conge.setStatut("BROUILLON");
            }
            if (conge.getPiecesJointes() == null) {
                conge.setPiecesJointes(new HashMap<>());
            }

            Conge saved = congeRepository.save(conge);
            log.info("Congé créé avec succès, ID: {}", saved.getId());
            return saved;
        } catch (Exception e) {
            log.error("Erreur lors de la création du congé", e);
            throw new RuntimeException("Erreur de création: " + e.getMessage());
        }
    }

    @Transactional
    public Conge updateConge(Long id, Conge conge) {
        try {
            Conge existing = congeRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Congé non trouvé avec l'ID: " + id));

            existing.setMinistere(conge.getMinistere());
            existing.setDirection(conge.getDirection());
            existing.setService(conge.getService());
            existing.setNom(conge.getNom());
            existing.setPrenom(conge.getPrenom());
            existing.setMatricule(conge.getMatricule());
            existing.setGrade(conge.getGrade());
            existing.setFonction(conge.getFonction());
            existing.setTelephone(conge.getTelephone());
            existing.setNature(conge.getNature());
            existing.setAutreNature(conge.getAutreNature());
            existing.setDateDebut(conge.getDateDebut());
            existing.setDateFin(conge.getDateFin());
            existing.setNombreJours(conge.getNombreJours());
            existing.setAdresse(conge.getAdresse());
            existing.setTelephoneAdresse(conge.getTelephoneAdresse());
            existing.setMotif(conge.getMotif());
            existing.setLieu(conge.getLieu());
            existing.setSignatureInteresse(conge.getSignatureInteresse());
            existing.setPiecesJointes(conge.getPiecesJointes());

            Conge updated = congeRepository.save(existing);
            log.info("Congé mis à jour avec succès, ID: {}", updated.getId());
            return updated;
        } catch (Exception e) {
            log.error("Erreur lors de la mise à jour du congé", e);
            throw new RuntimeException("Erreur de mise à jour: " + e.getMessage());
        }
    }

    @Transactional
    public void deleteConge(Long id) {
        try {
            congeRepository.deleteById(id);
            log.info("Congé supprimé avec succès, ID: {}", id);
        } catch (Exception e) {
            log.error("Erreur lors de la suppression du congé", e);
            throw new RuntimeException("Erreur de suppression: " + e.getMessage());
        }
    }

    @Transactional
    public Conge soumettreConge(Long id) {
        try {
            Conge conge = congeRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Congé non trouvé avec l'ID: " + id));
            conge.setStatut("SOUMIS");
            Conge updated = congeRepository.save(conge);
            log.info("Congé soumis avec succès, ID: {}", updated.getId());
            return updated;
        } catch (Exception e) {
            log.error("Erreur lors de la soumission du congé", e);
            throw new RuntimeException("Erreur de soumission: " + e.getMessage());
        }
    }

    @Transactional
    public Conge approuverConge(Long id, String commentaire) {
        try {
            Conge conge = congeRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Congé non trouvé avec l'ID: " + id));
            conge.setStatut("APPROUVE");
            Conge updated = congeRepository.save(conge);
            log.info("Congé approuvé avec succès, ID: {}", updated.getId());
            return updated;
        } catch (Exception e) {
            log.error("Erreur lors de l'approbation du congé", e);
            throw new RuntimeException("Erreur d'approbation: " + e.getMessage());
        }
    }

    @Transactional
    public Conge refuserConge(Long id, String motif) {
        try {
            Conge conge = congeRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Congé non trouvé avec l'ID: " + id));
            conge.setStatut("REFUSE");
            Conge updated = congeRepository.save(conge);
            log.info("Congé refusé avec succès, ID: {}", updated.getId());
            return updated;
        } catch (Exception e) {
            log.error("Erreur lors du refus du congé", e);
            throw new RuntimeException("Erreur de refus: " + e.getMessage());
        }
    }

    @Transactional
    public Conge annulerConge(Long id) {
        try {
            Conge conge = congeRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Congé non trouvé avec l'ID: " + id));
            conge.setStatut("ANNULE");
            Conge updated = congeRepository.save(conge);
            log.info("Congé annulé avec succès, ID: {}", updated.getId());
            return updated;
        } catch (Exception e) {
            log.error("Erreur lors de l'annulation du congé", e);
            throw new RuntimeException("Erreur d'annulation: " + e.getMessage());
        }
    }
}