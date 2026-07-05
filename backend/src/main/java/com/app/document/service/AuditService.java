package com.app.document.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import com.app.document.model.User;
import com.app.document.model.AuditLog;
import com.app.document.repository.AuditLogRepository;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    public void enregistrerAction(User utilisateur, String action, Long documentId, String details) {
        AuditLog auditLog = new AuditLog();
        auditLog.setUtilisateur(utilisateur);
        auditLog.setAction(action);
        auditLog.setDocumentId(documentId);
        auditLog.setDetails(details);
        auditLog.setDateAction(LocalDateTime.now());
        auditLog.setIpAddress("127.0.0.1");
        
        auditLogRepository.save(auditLog);
        log.info("AUDIT - Utilisateur: {}, Action: {}, Document: {}", 
                 utilisateur.getUsername(), action, documentId);
    }
}