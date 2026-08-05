// backend/src/main/java/com/app/document/repository/TdrRepository.java

package com.app.document.repository;

import com.app.document.model.Tdr;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface TdrRepository extends JpaRepository<Tdr, Long> {

    // 🔥 Méthode simplifiée - recherche uniquement par texte
    @Query("SELECT t FROM Tdr t WHERE " +
            "(:search IS NULL OR :search = '' OR " +
            "LOWER(t.titre) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(t.numero) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
            "LOWER(t.responsable) LIKE LOWER(CONCAT('%', :search, '%')))")
    List<Tdr> searchByText(@Param("search") String search);
}