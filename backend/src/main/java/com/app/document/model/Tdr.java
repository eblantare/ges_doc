// backend/src/main/java/com/app/document/model/Tdr.java

package com.app.document.model;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import javax.persistence.*;
import java.time.LocalDateTime;
import com.fasterxml.jackson.annotation.JsonFormat;

@Entity
@Table(name = "tdrs")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Tdr {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String numero;

    @Column(nullable = false)
    private String titre;

    @Column(nullable = false)
    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime date;

    @Column(columnDefinition = "TEXT")
    private String description;

    private String responsable;

    @Column(length = 20)
    @Enumerated(EnumType.STRING)
    private StatutTdr statut = StatutTdr.BROUILLON;

    @Column(columnDefinition = "TEXT")
    private String signature;

    @Column(columnDefinition = "TEXT")
    private String cachet;

    private String documentUrl;

    // Position de la signature
    private Float signatureX;
    private Float signatureY;
    private Float signatureWidth;
    private Float signatureHeight;

    // 🔥 Position du cachet
    private Float cachetX;
    private Float cachetY;
    private Float cachetWidth;
    private Float cachetHeight;

    @CreationTimestamp
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    private Long createurId;
    private String nomCreateur;

    public enum StatutTdr {
        BROUILLON, EN_COURS, VALIDE, SIGNE, CLOTURE
    }
}