package com.app.document.service;

import lombok.RequiredArgsConstructor;
import org.camunda.bpm.engine.TaskService;
import org.springframework.stereotype.Service;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class WorkflowActionService {

    private final TaskService taskService;

    /**
     * Pour le Directeur : Vérifier, Valider, Signer, Cacheter
     */
    public void actionDirecteur(String taskId, boolean valider, String signature, String cachet, String commentaire) {
        Map<String, Object> variables = new HashMap<>();
        variables.put("valide", valider);
        variables.put("signature", signature);
        variables.put("cachet", cachet);
        variables.put("commentaireDirecteur", commentaire);
        variables.put("dateAvis", java.time.LocalDateTime.now().toString());

        taskService.complete(taskId, variables);
    }

    /**
     * Pour le DG : Validation finale avec signature
     */
    public void actionDG(String taskId, boolean approuve, String signature, String cachetFinal, String remarques) {
        Map<String, Object> variables = new HashMap<>();
        variables.put("approuve", approuve);
        variables.put("signatureDG", signature);
        variables.put("cachetFinal", cachetFinal);
        variables.put("remarquesDG", remarques);
        variables.put("dateValidation", java.time.LocalDateTime.now().toString());

        taskService.complete(taskId, variables);
    }

    /**
     * Pour le Chef de bureau : Vérification
     */
    public void actionChefBureau(String taskId, boolean conforme, String observations) {
        Map<String, Object> variables = new HashMap<>();
        variables.put("conforme", conforme);
        variables.put("observations", observations);

        taskService.complete(taskId, variables);
    }

    /**
     * Pour le Chef de service : Approbation
     */
    public void actionChefService(String taskId, boolean approuve, String commentaire) {
        Map<String, Object> variables = new HashMap<>();
        variables.put("approuveService", approuve);
        variables.put("commentaireService", commentaire);

        taskService.complete(taskId, variables);
    }
}