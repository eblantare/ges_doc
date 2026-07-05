package com.app.document.config;

import com.app.document.model.User;
import com.app.document.model.Role;
import com.app.document.repository.UserRepository;
import com.app.document.repository.RoleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import java.util.Set;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        // Créer uniquement le rôle ADMIN s'il n'existe pas
        createAdminRoleIfNotExist();

        // Créer uniquement l'utilisateur ADMIN s'il n'existe pas
        createAdminUserIfNotExist();
    }

    private void createAdminRoleIfNotExist() {
        if (roleRepository.findByName("ROLE_ADMIN").isEmpty()) {
            Role adminRole = new Role();
            adminRole.setName("ROLE_ADMIN");
            adminRole.setDescription("Administrateur - Gestion complète du système");
            roleRepository.save(adminRole);
            log.info("Rôle ADMIN créé par défaut");
        }
    }

    private void createAdminUserIfNotExist() {
        if (userRepository.findByUsername("admin").isEmpty()) {
            Role adminRole = roleRepository.findByName("ROLE_ADMIN")
                    .orElseThrow(() -> new RuntimeException("Rôle ADMIN non trouvé"));

            User admin = new User();
            admin.setUsername("admin");
            admin.setPassword(passwordEncoder.encode("admin123"));
            admin.setNom("Admin");
            admin.setPrenom("System");
            admin.setEmail("admin@system.com");
            admin.setActif(true);
            admin.setRoles(Set.of(adminRole));

            userRepository.save(admin);
            log.info("Utilisateur ADMIN créé par défaut: admin / admin123");
            log.info("⚠️  Tous les autres utilisateurs et rôles doivent être créés manuellement via l'interface d'administration.");
        }
    }
}