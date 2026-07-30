// backend/src/main/java/com/app/document/service/PermissionService.java

package com.app.document.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.app.document.dto.PermissionDTO;
import com.app.document.model.Permission;
import com.app.document.repository.PermissionRepository;
import com.app.document.exception.ResourceNotFoundException;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class PermissionService {

    private final PermissionRepository permissionRepository;

    public List<Permission> getAllPermissions(String search, String statut, String dateDebut, String dateFin) {
        log.info("📋 Récupération des permissions - search: {}, statut: {}", search, statut);

        if (search != null && !search.isEmpty()) {
            return permissionRepository.findByNomContainingIgnoreCaseOrPrenomContainingIgnoreCaseOrMatriculeContainingIgnoreCase(
                    search, search, search
            );
        }
        if (statut != null && !statut.isEmpty()) {
            return permissionRepository.findByStatut(statut);
        }
        return permissionRepository.findAll();
    }

    public Permission getPermissionById(Long id) {
        log.info("📋 Récupération de la permission ID: {}", id);
        return permissionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Permission non trouvée avec l'id: " + id));
    }

    public Permission createPermission(PermissionDTO dto) {
        log.info("📤 Création d'une nouvelle permission pour: {} {}", dto.getPrenom(), dto.getNom());

        Permission permission = new Permission();
        mapDtoToEntity(dto, permission);
        permission.setStatut(dto.getStatut() != null ? dto.getStatut() : "SOUMIS");

        Permission saved = permissionRepository.save(permission);
        log.info("✅ Permission créée avec l'ID: {}", saved.getId());
        return saved;
    }

    public Permission updatePermission(Long id, PermissionDTO dto) {
        log.info("📤 Mise à jour de la permission ID: {}", id);

        Permission permission = permissionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Permission non trouvée avec l'id: " + id));

        mapDtoToEntity(dto, permission);
        permission.setUpdatedAt(LocalDateTime.now());

        Permission saved = permissionRepository.save(permission);
        log.info("✅ Permission mise à jour: {}", saved.getId());
        return saved;
    }

    public void deletePermission(Long id) {
        log.info("🗑️ Suppression de la permission ID: {}", id);

        Permission permission = permissionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Permission non trouvée avec l'id: " + id));

        permissionRepository.delete(permission);
        log.info("✅ Permission supprimée: {}", id);
    }

    public Permission approuverPermission(Long id, String commentaire) {
        log.info("✅ Approbation de la permission ID: {}, Commentaire: {}", id, commentaire);

        Permission permission = permissionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Permission non trouvée avec l'id: " + id));

        permission.setStatut("APPROUVE");
        permission.setObservationsSuperieur(commentaire);
        permission.setUpdatedAt(LocalDateTime.now());

        return permissionRepository.save(permission);
    }

    public Permission refuserPermission(Long id, String motif) {
        log.info("❌ Refus de la permission ID: {}, Motif: {}", id, motif);

        Permission permission = permissionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Permission non trouvée avec l'id: " + id));

        permission.setStatut("REFUSE");
        permission.setObservationsSuperieur(motif);
        permission.setUpdatedAt(LocalDateTime.now());

        return permissionRepository.save(permission);
    }

    public Permission annulerPermission(Long id) {
        log.info("🔄 Annulation de la permission ID: {}", id);

        Permission permission = permissionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Permission non trouvée avec l'id: " + id));

        permission.setStatut("ANNULE");
        permission.setUpdatedAt(LocalDateTime.now());

        return permissionRepository.save(permission);
    }

    private void mapDtoToEntity(PermissionDTO dto, Permission entity) {
        entity.setNom(dto.getNom());
        entity.setPrenom(dto.getPrenom());
        entity.setMatricule(dto.getMatricule());
        entity.setFonction(dto.getFonction());
        entity.setTelephone(dto.getTelephone());
        entity.setDateDepart(dto.getDateDepart());
        entity.setHeureDepart(dto.getHeureDepart());
        entity.setDateRetour(dto.getDateRetour());
        entity.setHeureReprise(dto.getHeureReprise());
        entity.setMotif(dto.getMotif());
        entity.setLieu(dto.getLieu());
        entity.setDateDemande(dto.getDateDemande());
        entity.setSignatureDemandeur(dto.getSignatureDemandeur());
        entity.setAvisSuperieur(dto.getAvisSuperieur());
        entity.setObservationsSuperieur(dto.getObservationsSuperieur());
        entity.setNomSuperieur(dto.getNomSuperieur());
        entity.setSignatureSuperieur(dto.getSignatureSuperieur());
        entity.setDateAvis(dto.getDateAvis());
        entity.setDecisionAutorite(dto.getDecisionAutorite());
        entity.setDureeAccordee(dto.getDureeAccordee());
        entity.setNomAutorite(dto.getNomAutorite());
        entity.setQualiteAutorite(dto.getQualiteAutorite());
        entity.setSignatureAutorite(dto.getSignatureAutorite());
        entity.setCachetAutorite(dto.getCachetAutorite());
        entity.setDateDecision(dto.getDateDecision());
    }
}