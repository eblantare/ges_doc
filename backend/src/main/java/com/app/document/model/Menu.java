// backend/src/main/java/com/app/document/model/Menu.java

package com.app.document.model;

import javax.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "menus")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Menu {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String menuId;

    @Column(nullable = false)
    private String label;

    private String icon;

    private String route;

    private String permission;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id")
    private Menu parent;

    @OneToMany(mappedBy = "parent", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private List<Menu> children = new ArrayList<>();

    @Column(nullable = false)
    private Integer displayOrder = 0;

    @Column(nullable = false)
    private Boolean visible = true;

    // 🔥 Constructeur pour faciliter la création
    public Menu(String menuId, String label, String icon, String route, Integer displayOrder) {
        this.menuId = menuId;
        this.label = label;
        this.icon = icon;
        this.route = route;
        this.displayOrder = displayOrder != null ? displayOrder : 0;
        this.visible = true;
    }
}