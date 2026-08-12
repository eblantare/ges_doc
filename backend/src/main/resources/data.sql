-- Exécuter directement dans PostgreSQL

-- Insérer les menus
INSERT INTO menus (menu_id, label, icon, route, parent_id, display_order, visible) VALUES
                                                                                       ('dashboard', 'Dashboard', '🏠', '/dashboard', NULL, 1, true),
                                                                                       ('documents', 'Documents', '📄', NULL, NULL, 2, true),
                                                                                       ('documents.couriers-arrives', 'Courriers arrivés', '📥', '/documents/couriers-arrives', NULL, 1, true),
                                                                                       ('documents.couriers-depart', 'Courriers départ', '📤', '/documents/couriers-depart', NULL, 2, true),
                                                                                       ('documents.tdr', 'TDR', '📋', '/documents/tdr', NULL, 3, true),
                                                                                       ('documents.ordres-mission', 'Ordres de mission', '📋', '/documents/ordres-mission', NULL, 4, true),
                                                                                       ('documents.lettres-invitation', 'Lettres d''invitation', '📩', '/documents/lettres-invitation', NULL, 5, true),
                                                                                       ('documents.permissions', 'Permissions', '🔑', '/documents/permissions', NULL, 6, true),
                                                                                       ('documents.conges', 'Congés', '🏖️', '/documents/conges', NULL, 7, true),
                                                                                       ('tasks', 'Mes tâches', '✅', '/tasks', NULL, 3, true),
                                                                                       ('archives', 'Archives', '📂', NULL, NULL, 4, true),
                                                                                       ('archives.courriers-arrives', 'Courriers arrivés', '📥', '/archives/courriers-arrives-archives', NULL, 1, true),
                                                                                       ('archives.courriers-depart', 'Courriers départ', '📤', '/archives/courriers-depart-archives', NULL, 2, true),
                                                                                       ('archives.rapport-reunion', 'Rapport réunion personnel', '📋', '/archives/rapport-reunion-personnel', NULL, 3, true),
                                                                                       ('archives.psn', 'PSN', '📊', '/archives/psn', NULL, 4, true),
                                                                                       ('archives.pse', 'PSE', '📈', '/archives/pse', NULL, 5, true),
                                                                                       ('archives.rapport-annuelle', 'Rapport annuelle', '📅', '/archives/rapport-annuelle', NULL, 6, true),
                                                                                       ('archives.pta', 'PTA', '📑', '/archives/pta', NULL, 7, true),
                                                                                       ('archives.rapport-campagne', 'Rapport Campagne', '📣', '/archives/rapport-campagne', NULL, 8, true),
                                                                                       ('archives.autres-rapports', 'Autres rapports', '📁', '/archives/autres-rapports', NULL, 9, true),
                                                                                       ('admin', 'Administration', '⚙️', NULL, NULL, 5, true),
                                                                                       ('admin.users', 'Utilisateurs', NULL, '/admin/users', NULL, 1, true),
                                                                                       ('admin.roles', 'Rôles et permissions', NULL, '/admin/roles', NULL, 2, true),
                                                                                       ('admin.audit', 'Journal d''audit', NULL, '/admin/audit', NULL, 3, true),
                                                                                       ('admin.settings', 'Paramètres', NULL, '/admin/settings', NULL, 4, true);

-- Mettre à jour les relations parent-enfant
UPDATE menus SET parent_id = (SELECT id FROM menus WHERE menu_id = 'documents')
WHERE menu_id IN ('documents.couriers-arrives', 'documents.couriers-depart', 'documents.tdr', 'documents.ordres-mission', 'documents.lettres-invitation', 'documents.permissions', 'documents.conges');

UPDATE menus SET parent_id = (SELECT id FROM menus WHERE menu_id = 'archives')
WHERE menu_id IN ('archives.courriers-arrives', 'archives.courriers-depart', 'archives.rapport-reunion', 'archives.psn', 'archives.pse', 'archives.rapport-annuelle', 'archives.pta', 'archives.rapport-campagne', 'archives.autres-rapports');

UPDATE menus SET parent_id = (SELECT id FROM menus WHERE menu_id = 'admin')
WHERE menu_id IN ('admin.users', 'admin.roles', 'admin.audit', 'admin.settings');