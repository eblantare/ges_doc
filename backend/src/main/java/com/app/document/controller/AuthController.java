package com.app.document.controller;

import com.app.document.model.User;
import com.app.document.model.Role;
import com.app.document.repository.UserRepository;
import com.app.document.service.EmailService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import com.app.document.dto.ForgotPasswordRequest;
import com.app.document.dto.ResetPasswordRequest;
import com.app.document.dto.VerifyCodeRequest;
import java.util.Random;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
@Slf4j
public class AuthController {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    private final Map<String, String> resetCodes = new ConcurrentHashMap<>();
    private final Map<String, Long> resetCodeTimestamps = new ConcurrentHashMap<>();
    private final Random random = new Random();

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> request) {
        String username = request.get("username");
        String password = request.get("password");

        log.info("Tentative de connexion pour: {}", username);

        User user = userRepository.findByUsername(username).orElse(null);

        if (user == null) {
            log.warn("Utilisateur non trouvé: {}", username);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Nom d'utilisateur incorrect");
        }

        if (passwordEncoder.matches(password, user.getPassword())) {
            log.info("Connexion réussie pour: {}", user.getUsername());

            // Convertir les rôles en GrantedAuthority
            var authorities = user.getRoles().stream()
                    .map(role -> new SimpleGrantedAuthority(role.getName()))
                    .collect(Collectors.toList());

            // Créer un UserDetails pour Spring Security
            org.springframework.security.core.userdetails.User userDetails =
                    new org.springframework.security.core.userdetails.User(
                            user.getUsername(),
                            user.getPassword(),
                            authorities
                    );

            // Créer l'authentification Spring Security
            UsernamePasswordAuthenticationToken authentication =
                    new UsernamePasswordAuthenticationToken(userDetails, null, authorities);
            SecurityContextHolder.getContext().setAuthentication(authentication);

            // Récupérer les noms des rôles
            Set<String> roleNames = user.getRoles().stream()
                    .map(Role::getName)
                    .collect(Collectors.toSet());

            Map<String, Object> response = new HashMap<>();
            response.put("success", true);
            response.put("message", "Connexion réussie");
            response.put("id", user.getId());
            response.put("username", user.getUsername());
            response.put("nom", user.getNom());
            response.put("prenom", user.getPrenom());
            response.put("email", user.getEmail());
            response.put("roles", roleNames);  // ← AJOUT DES RÔLES (tableau)
            response.put("actif", user.isActif());

            return ResponseEntity.ok(response);
        } else {
            log.warn("Mot de passe incorrect pour: {}", username);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Mot de passe incorrect");
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout() {
        SecurityContextHolder.clearContext();
        return ResponseEntity.ok(Map.of("success", true, "message", "Déconnexion réussie"));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody ForgotPasswordRequest request) {
        log.info("Demande de réinitialisation pour: {}", request.getEmail());

        if (request.getEmail() == null || request.getEmail().isEmpty()) {
            return ResponseEntity.badRequest().body("L'email est obligatoire");
        }

        User user = userRepository.findByEmail(request.getEmail()).orElse(null);

        if (user == null) {
            log.warn("Email non trouvé: {}", request.getEmail());
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Aucun compte trouvé avec cet email");
        }

        String resetCode = String.format("%06d", random.nextInt(999999));

        resetCodes.put(request.getEmail(), resetCode);
        resetCodeTimestamps.put(request.getEmail(), System.currentTimeMillis());

        // Envoyer l'email avec le code
        emailService.sendResetCode(request.getEmail(), resetCode);

        log.info("Code généré pour {}: {}", request.getEmail(), resetCode);

        Map<String, String> response = new HashMap<>();
        response.put("message", "Un code de réinitialisation a été envoyé à votre email");
        response.put("code", resetCode);

        return ResponseEntity.ok(response);
    }

    @PostMapping("/verify-code")
    public ResponseEntity<?> verifyCode(@RequestBody VerifyCodeRequest request) {
        log.info("Vérification du code pour: {}", request.getEmail());

        String storedCode = resetCodes.get(request.getEmail());
        Long timestamp = resetCodeTimestamps.get(request.getEmail());

        if (storedCode == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("Aucune demande de réinitialisation trouvée");
        }

        if (System.currentTimeMillis() - timestamp > 900000) {
            resetCodes.remove(request.getEmail());
            resetCodeTimestamps.remove(request.getEmail());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("Code expiré. Veuillez refaire une demande");
        }

        if (!storedCode.equals(request.getCode())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("Code invalide");
        }

        Map<String, String> response = new HashMap<>();
        response.put("message", "Code valide");
        response.put("email", request.getEmail());

        return ResponseEntity.ok(response);
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody ResetPasswordRequest request) {
        log.info("Réinitialisation du mot de passe pour: {}", request.getEmail());

        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("Les mots de passe ne correspondent pas");
        }

        String password = request.getNewPassword();
        if (password.length() < 8) {
            return ResponseEntity.badRequest().body("Le mot de passe doit contenir au moins 8 caractères");
        }
        if (!password.matches(".*[A-Z].*")) {
            return ResponseEntity.badRequest().body("Le mot de passe doit contenir au moins une lettre majuscule");
        }
        if (!password.matches(".*[0-9].*")) {
            return ResponseEntity.badRequest().body("Le mot de passe doit contenir au moins un chiffre");
        }

        String storedCode = resetCodes.get(request.getEmail());
        Long timestamp = resetCodeTimestamps.get(request.getEmail());

        if (storedCode == null || !storedCode.equals(request.getCode())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("Code invalide");
        }

        if (System.currentTimeMillis() - timestamp > 900000) {
            resetCodes.remove(request.getEmail());
            resetCodeTimestamps.remove(request.getEmail());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("Code expiré");
        }

        User user = userRepository.findByEmail(request.getEmail()).orElse(null);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body("Utilisateur non trouvé");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        resetCodes.remove(request.getEmail());
        resetCodeTimestamps.remove(request.getEmail());

        log.info("Mot de passe réinitialisé avec succès pour: {}", request.getEmail());

        Map<String, String> response = new HashMap<>();
        response.put("message", "Mot de passe réinitialisé avec succès");

        return ResponseEntity.ok(response);
    }
}