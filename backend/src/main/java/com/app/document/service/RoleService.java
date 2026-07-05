package com.app.document.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.app.document.model.Role;
import com.app.document.repository.RoleRepository;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RoleService {

    private final RoleRepository roleRepository;

    /**
     * Récupérer tous les rôles
     */
    public List<Role> getAllRoles() {
        return roleRepository.findAll();
    }

    /**
     * Récupérer un rôle par son nom
     */
    public Role getRoleByName(String name) {
        return roleRepository.findByName(name).orElse(null);
    }
}