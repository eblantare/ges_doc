-- Insertion des rôles
INSERT INTO roles (name, description) VALUES 
('ROLE_SECRETAIRE', 'Peut créer et éditer les documents'),
('ROLE_SUPERIEUR', 'Peut approuver les documents'),
('ROLE_DIRECTEUR', 'Peut valider les documents'),
('ROLE_ARCHIVISTE', 'Peut archiver les documents'),
('ROLE_ADMIN', 'Administration complète');

-- Insertion des utilisateurs tests
-- Mot de passe pour tous: password123
-- Hash BCrypt: $2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG
INSERT INTO users (username, password, nom, prenom, email, hierarchie_niveau, actif) VALUES 
('secretaire1', '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG', 'Martin', 'Julie', 'julie@company.com', 1, true),
('chef_service', '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG', 'Bernard', 'Jean', 'jean@company.com', 2, true),
('directeur', '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG', 'Petit', 'Claire', 'claire@company.com', 3, true),
('archiviste', '$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG', 'Dubois', 'Marc', 'marc@company.com', 4, true);

-- Attribution des rôles
INSERT INTO user_roles (user_id, role_id) VALUES 
(1, (SELECT id FROM roles WHERE name = 'ROLE_SECRETAIRE')),
(2, (SELECT id FROM roles WHERE name = 'ROLE_SUPERIEUR')),
(3, (SELECT id FROM roles WHERE name = 'ROLE_DIRECTEUR')),
(4, (SELECT id FROM roles WHERE name = 'ROLE_ARCHIVISTE'));

-- Hiérarchie
UPDATE users SET superieur_id = 2 WHERE id = 1;
UPDATE users SET superieur_id = 3 WHERE id = 2;