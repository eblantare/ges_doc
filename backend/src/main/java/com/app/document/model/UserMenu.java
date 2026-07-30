// backend/src/main/java/com/app/document/model/UserMenu.java

package com.app.document.model;

import javax.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Entity
@Table(name = "user_menus", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"user_id", "menu_id"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserMenu {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "menu_id", nullable = false)
    private Menu menu;
}