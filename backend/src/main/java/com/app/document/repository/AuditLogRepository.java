package com.app.document.repository;

import com.app.document.model.AuditLog;
import com.app.document.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    List<AuditLog> findByUtilisateurOrderByDateActionDesc(User utilisateur);
    List<AuditLog> findByDocumentIdOrderByDateActionDesc(Long documentId);
    List<AuditLog> findByDateActionBetween(LocalDateTime debut, LocalDateTime fin);
}