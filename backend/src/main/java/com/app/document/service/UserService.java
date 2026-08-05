// backend/src/main/java/com/app/document/service/UserService.java

package com.app.document.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.app.document.dto.UserDTO;
import com.app.document.dto.UserCreateDTO;
import com.app.document.dto.UserUpdateDTO;
import com.app.document.exception.BusinessException;
import com.app.document.exception.ResourceNotFoundException;
import com.app.document.model.Role;
import com.app.document.model.User;
import com.app.document.repository.RoleRepository;
import com.app.document.repository.UserRepository;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private final MenuService menuService; // 🔥 Injection de MenuService

    public User createUser(UserCreateDTO userDTO, User createdBy) {
        log.info("Création d'un nouvel utilisateur: {}", userDTO.getUsername());
        log.info("📥 menuIds reçus dans createUser: {}", userDTO.getMenuIds());

        if (userRepository.existsByUsername(userDTO.getUsername())) {
            throw new BusinessException("Le nom d'utilisateur '" + userDTO.getUsername() + "' est déjà utilisé");
        }

        if (userRepository.existsByEmail(userDTO.getEmail())) {
            throw new BusinessException("L'email '" + userDTO.getEmail() + "' est déjà utilisé");
        }

        User user = new User();
        user.setUsername(userDTO.getUsername());
        user.setPassword(passwordEncoder.encode(userDTO.getPassword()));
        user.setNom(userDTO.getNom());
        user.setPrenom(userDTO.getPrenom());
        user.setEmail(userDTO.getEmail());

        user.setTelephone(userDTO.getTelephone());
        user.setMatricule(userDTO.getMatricule());
        user.setFonction(userDTO.getFonction());
        user.setGrade(userDTO.getGrade());
        user.setNiveauHierarchique(userDTO.getNiveauHierarchique());
        user.setActif(true);

        Set<Role> roles = new HashSet<>();
        if (userDTO.getRoles() != null) {
            for (String roleName : userDTO.getRoles()) {
                Role role = roleRepository.findByName(roleName)
                        .orElseThrow(() -> new ResourceNotFoundException("Rôle non trouvé: " + roleName));
                roles.add(role);
            }
        }
        user.setRoles(roles);

        if (userDTO.getSuperieurId() != null) {
            User superieur = userRepository.findById(userDTO.getSuperieurId())
                    .orElseThrow(() -> new ResourceNotFoundException("Supérieur non trouvé"));
            user.setSuperieurHierarchique(superieur);
        }

        User saved = userRepository.save(user);

        // 🔥 SAUVEGARDE DES MENUS
        if (userDTO.getMenuIds() != null && !userDTO.getMenuIds().isEmpty()) {
            log.info("📥 Assignation des menus à l'utilisateur {}: {}", saved.getId(), userDTO.getMenuIds());
            menuService.assignMenusToUser(saved.getId(), userDTO.getMenuIds());
        } else {
            log.info("⚠️ Aucun menu reçu pour l'utilisateur {}", saved.getId());
        }

        auditService.enregistrerAction(createdBy, "CREATION_UTILISATEUR", null,
                "Utilisateur créé: " + user.getUsername());

        return saved;
    }

    public User updateUser(Long id, UserUpdateDTO userDTO, User updatedBy) {
        log.info("Mise à jour de l'utilisateur: {}", id);
        log.info("📥 menuIds reçus dans updateUser: {}", userDTO.getMenuIds());

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        // Vérifier si le username existe déjà (sauf pour l'utilisateur lui-même)
        if (userDTO.getUsername() != null && !userDTO.getUsername().equals(user.getUsername())) {
            if (userRepository.existsByUsername(userDTO.getUsername())) {
                throw new BusinessException("Le nom d'utilisateur '" + userDTO.getUsername() + "' est déjà utilisé par un autre utilisateur");
            }
            user.setUsername(userDTO.getUsername());
        }

        // Vérifier si l'email existe déjà (sauf pour l'utilisateur lui-même)
        if (userDTO.getEmail() != null && !userDTO.getEmail().equals(user.getEmail())) {
            if (userRepository.existsByEmail(userDTO.getEmail())) {
                throw new BusinessException("L'email '" + userDTO.getEmail() + "' est déjà utilisé par un autre utilisateur");
            }
            user.setEmail(userDTO.getEmail());
        }

        user.setNom(userDTO.getNom());
        user.setPrenom(userDTO.getPrenom());

        if (userDTO.getTelephone() != null) {
            user.setTelephone(userDTO.getTelephone());
        }
        if (userDTO.getMatricule() != null) {
            user.setMatricule(userDTO.getMatricule());
        }
        if (userDTO.getFonction() != null) {
            user.setFonction(userDTO.getFonction());
        }
        if (userDTO.getGrade() != null) {
            user.setGrade(userDTO.getGrade());
        }

        user.setNiveauHierarchique(userDTO.getNiveauHierarchique());
        user.setActif(userDTO.isActif());

        if (userDTO.getPassword() != null && !userDTO.getPassword().isEmpty()) {
            user.setPassword(passwordEncoder.encode(userDTO.getPassword()));
        }

        if (userDTO.getRoles() != null) {
            Set<Role> roles = new HashSet<>();
            for (String roleName : userDTO.getRoles()) {
                Role role = roleRepository.findByName(roleName)
                        .orElseThrow(() -> new ResourceNotFoundException("Rôle non trouvé: " + roleName));
                roles.add(role);
            }
            user.setRoles(roles);
        }

        if (userDTO.getSuperieurId() != null) {
            User superieur = userRepository.findById(userDTO.getSuperieurId())
                    .orElseThrow(() -> new ResourceNotFoundException("Supérieur non trouvé"));
            user.setSuperieurHierarchique(superieur);
        }

        User saved = userRepository.save(user);

        // 🔥 SAUVEGARDE DES MENUS (toujours, même si la liste est vide)
        log.info("📥 Mise à jour des menus pour l'utilisateur {}: {}", saved.getId(), userDTO.getMenuIds());
        menuService.assignMenusToUser(saved.getId(), userDTO.getMenuIds() != null ? userDTO.getMenuIds() : new ArrayList<>());

        auditService.enregistrerAction(updatedBy, "MODIFICATION_UTILISATEUR", null,
                "Utilisateur modifié: " + user.getUsername());

        return saved;
    }

    public void deleteUser(Long id, User deletedBy) {
        log.info("Suppression de l'utilisateur: {}", id);

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        user.setActif(false);
        userRepository.save(user);

        auditService.enregistrerAction(deletedBy, "SUPPRESSION_UTILISATEUR", null,
                "Utilisateur désactivé: " + user.getUsername());
    }

    public void changePassword(Long id, String ancienMotDePasse, String nouveauMotDePasse, User currentUser) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        if (!currentUser.getId().equals(id) &&
                currentUser.getRoles().stream().noneMatch(r -> r.getName().equals("ROLE_ADMIN"))) {
            throw new BusinessException("Vous n'êtes pas autorisé à changer ce mot de passe");
        }

        if (!passwordEncoder.matches(ancienMotDePasse, user.getPassword())) {
            throw new BusinessException("Ancien mot de passe incorrect");
        }

        user.setPassword(passwordEncoder.encode(nouveauMotDePasse));
        userRepository.save(user);

        auditService.enregistrerAction(currentUser, "CHANGEMENT_MOT_DE_PASSE", null,
                "Mot de passe changé pour: " + user.getUsername());
    }

    @Transactional(readOnly = true)
    public List<UserDTO> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public UserDTO getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));
        return convertToDTO(user);
    }

    @Transactional(readOnly = true)
    public List<UserDTO> getHierarchie(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur non trouvé"));

        List<User> hierarchie = new ArrayList<>();
        User current = user;
        while (current != null) {
            hierarchie.add(current);
            current = current.getSuperieurHierarchique();
        }

        return hierarchie.stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    private UserDTO convertToDTO(User user) {
        UserDTO dto = new UserDTO();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setNom(user.getNom());
        dto.setPrenom(user.getPrenom());
        dto.setEmail(user.getEmail());
        dto.setTelephone(user.getTelephone());
        dto.setMatricule(user.getMatricule());
        dto.setFonction(user.getFonction());
        dto.setGrade(user.getGrade());
        dto.setNiveauHierarchique(user.getNiveauHierarchique());
        dto.setActif(user.isActif());

        if (user.getSuperieurHierarchique() != null) {
            dto.setSuperieurId(user.getSuperieurHierarchique().getId());
            dto.setSuperieurNom(user.getSuperieurHierarchique().getNom() + " " +
                    user.getSuperieurHierarchique().getPrenom());
        }

        if (user.getRoles() != null && !user.getRoles().isEmpty()) {
            dto.setRoles(user.getRoles().stream()
                    .map(Role::getName)
                    .collect(Collectors.toSet()));
        }

        return dto;
    }

    public User findByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé: " + username));
    }
}