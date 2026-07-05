package com.app.document.workflow;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.camunda.bpm.engine.RuntimeService;
import org.camunda.bpm.engine.TaskService;
import org.camunda.bpm.engine.runtime.ProcessInstance;
import org.camunda.bpm.engine.task.Task;
import org.springframework.stereotype.Component;
import com.app.document.model.Document;
import com.app.document.model.User;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
@Slf4j
public class DocumentWorkflow {
    
    private final RuntimeService runtimeService;
    private final TaskService taskService;
    
    private static final String PROCESS_KEY = "document_approval";
    
    /**
     * Démarrer un nouveau processus d'approbation pour un document
     */
    public ProcessInstance demarrerProcessus(Document document, User createur) {
        log.info("Démarrage du processus d'approbation pour le document: {}", document.getReference());
        
        Map<String, Object> variables = new HashMap<>();
        variables.put("documentId", document.getId());
        variables.put("documentReference", document.getReference());
        variables.put("createurId", createur.getId());
        variables.put("createurUsername", createur.getUsername());
        variables.put("chefId", createur.getSuperieurHierarchique() != null ? 
                      createur.getSuperieurHierarchique().getId() : null);
        
        ProcessInstance processInstance = runtimeService
            .startProcessInstanceByKey(PROCESS_KEY, document.getReference(), variables);
        
        log.info("Processus démarré avec l'ID: {}", processInstance.getId());
        return processInstance;
    }
    
    /**
     * Valider une tâche d'approbation
     */
    public void validerApprobation(String taskId, String username, String commentaire, boolean approuve) {
        Task task = taskService.createTaskQuery().taskId(taskId).singleResult();
        
        if (task == null) {
            throw new RuntimeException("Tâche non trouvée");
        }
        
        Map<String, Object> variables = new HashMap<>();
        variables.put("approuve", approuve);
        variables.put("commentaire", commentaire);
        variables.put("approbateur", username);
        
        taskService.complete(taskId, variables);
        log.info("Tâche {} validée par {}: {}", taskId, username, approuve ? "Approuvé" : "Rejeté");
    }
    
    /**
     * Récupérer les tâches d'un utilisateur
     */
    public List<Map<String, Object>> getTachesUtilisateur(String username) {
        List<Task> tasks = taskService.createTaskQuery()
            .taskAssignee(username)
            .orderByTaskCreateTime()
            .desc()
            .list();
        
        return tasks.stream().map(task -> {
            Map<String, Object> tacheInfo = new HashMap<>();
            tacheInfo.put("id", task.getId());
            tacheInfo.put("name", task.getName());
            tacheInfo.put("createTime", task.getCreateTime());
            tacheInfo.put("processInstanceId", task.getProcessInstanceId());
            tacheInfo.put("documentReference", task.getProcessInstanceId());
            return tacheInfo;
        }).collect(Collectors.toList());
    }
}