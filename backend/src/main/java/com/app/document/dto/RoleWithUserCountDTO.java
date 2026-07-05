// backend/src/main/java/com/app/document/dto/RoleWithUserCountDTO.java
package com.app.document.dto;

import com.app.document.model.Role;
import lombok.Data;

@Data
public class RoleWithUserCountDTO {
    private Long id;
    private String name;
    private String description;
    private long userCount;  // ✅ Nombre d'utilisateurs associés

    public RoleWithUserCountDTO(Role role, long userCount) {
        this.id = role.getId();
        this.name = role.getName();
        this.description = role.getDescription();
        this.userCount = userCount;
    }
}