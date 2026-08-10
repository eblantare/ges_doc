package com.app.document.service;

import com.app.document.model.Document;
import com.app.document.model.DocumentEtat;
import com.app.document.model.User;
import com.app.document.repository.DocumentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class WorkflowService {

    private final DocumentRepository documentRepository;

    // 🔥 Remplacement de la lourdeur Camunda par une action simple
    @Transactional
    public void demarrerWorkflow(Document document, User createur) {
        log.info("Soumission du document ID: {} par {}", document.getId(), createur.getUsername());

        // Dans votre métier, on passe simplement le document en "SOUMIS"
        document.setEtat(DocumentEtat.SOUMIS);
        documentRepository.save(document);

        log.info("✅ Document soumis avec succès ! Nouveau statut: SOUMIS");
    }
}