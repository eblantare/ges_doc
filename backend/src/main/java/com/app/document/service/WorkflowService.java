package com.app.document.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.camunda.bpm.engine.RuntimeService;
import org.camunda.bpm.engine.TaskService;
import org.camunda.bpm.engine.runtime.ProcessInstance;
import org.camunda.bpm.engine.task.Task;
import org.springframework.stereotype.Service;
import com.app.document.model.Document;
import com.app.document.model.User;
import com.app.document.repository.DocumentRepository;
import com.app.document.repository.UserRepository;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class WorkflowService {

    private final RuntimeService runtimeService;
    private final TaskService taskService;
    private final DocumentRepository documentRepository;
    private final UserRepository userRepository;

    /**
     * Démarrer le workflow pour un document
     */
    public String demarrerWorkflow(Document document, User createur) {
        log.info("Démarrage du workflow pour document: {}", document.getId());

        // Récupérer les utilisateurs par leurs rôles
        User chefBureau = userRepository.findByUsername("chef_bureau")
                .orElseThrow(() -> new RuntimeException("Chef de bureau non trouvé"));
        User chefService = userRepository.findByUsername("chef_service")
                .orElseThrow(() -> new RuntimeException("Chef de service non trouvé"));
        User directeur = userRepository.findByUsername("directeur")
                .orElseThrow(() -> new RuntimeException("Directeur non trouvé"));
        User dg = userRepository.findByUsername("dg")
                .orElseThrow(() -> new RuntimeException("Directeur Général non trouvé"));

        Map<String, Object> variables = new HashMap<>();
        variables.put("documentId", document.getId());
        variables.put("documentRef", document.getReference());
        variables.put("documentTitre", document.getTitre());
        variables.put("createur", createur.getUsername());
        variables.put("secretaire", createur.getUsername());
        variables.put("chefBureau", chefBureau.getUsername());
        variables.put("chefService", chefService.getUsername());
        variables.put("directeur", directeur.getUsername());
        variables.put("dg", dg.getUsername());
        variables.put("archiviste", "archiviste");
        variables.put("secretariat", "secretariat");

        ProcessInstance process = runtimeService.startProcessInstanceByKey(
                "document_approval",
                String.valueOf(document.getId()),
                variables
        );

        log.info("Workflow démarré avec processInstanceId: {}", process.getId());

        // Récupérer la première tâche
        Task firstTask = taskService.createTaskQuery()
                .processInstanceId(process.getId())
                .singleResult();

        if (firstTask != null) {
            document.setCurrentTaskId(firstTask.getId());
            document.setCurrentStep(firstTask.getName());
        }
        document.setProcessInstanceId(process.getId());
        documentRepository.save(document);

        return process.getId();
    }

    /**
     * Compléter une tâche
     */
    public void completerTache(String taskId, boolean approuve, String commentaire, String username) {
        Task task = taskService.createTaskQuery().taskId(taskId).singleResult();

        if (task == null) {
            throw new RuntimeException("Tâche non trouvée");
        }

        Map<String, Object> variables = new HashMap<>();
        variables.put("approuve", approuve);
        variables.put("commentaire", commentaire);
        variables.put("approbateur", username);

        taskService.complete(taskId, variables);

        // Mettre à jour le document
        String processInstanceId = task.getProcessInstanceId();

        // CORRECTION : Utiliser .orElse(null) pour extraire le document de l'Optional
        Document document = documentRepository.findByProcessInstanceId(processInstanceId).orElse(null);

        if (document != null) {
            // Récupérer la prochaine tâche
            Task nextTask = taskService.createTaskQuery()
                    .processInstanceId(processInstanceId)
                    .singleResult();

            if (nextTask != null) {
                document.setCurrentTaskId(nextTask.getId());
                document.setCurrentStep(nextTask.getName());
            }
            documentRepository.save(document);
        }

        log.info("Tâche {} complétée par {} - Approuvé: {}", taskId, username, approuve);
    }

    /**
     * Récupérer les tâches d'un utilisateur
     */
    public Map<String, Object> getTachesUtilisateur(String username) {
        Map<String, Object> result = new HashMap<>();

        var tasks = taskService.createTaskQuery()
                .taskAssignee(username)
                .orderByTaskCreateTime()
                .desc()
                .list();

        result.put("count", tasks.size());
        result.put("tasks", tasks);

        return result;
    }
}