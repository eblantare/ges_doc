package com.app.document.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.camunda.bpm.engine.TaskService;
import org.camunda.bpm.engine.task.Task;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import com.app.document.dto.ApiResponse;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/workflow")
@RequiredArgsConstructor
@Slf4j
public class WorkflowController {

    private final TaskService taskService;

    /**
     * Récupérer les tâches de l'utilisateur connecté
     */
    @GetMapping("/tasks")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getMyTasks(
            @AuthenticationPrincipal UserDetails userDetails) {

        String username = userDetails.getUsername();
        log.info("Récupération des tâches pour: {}", username);

        List<Task> tasks = taskService.createTaskQuery()
                .taskAssignee(username)
                .orderByTaskCreateTime()
                .desc()
                .list();

        List<Map<String, Object>> taskList = new ArrayList<>();
        for (Task task : tasks) {
            Map<String, Object> taskInfo = new HashMap<>();
            taskInfo.put("id", task.getId());
            taskInfo.put("name", task.getName());
            taskInfo.put("assignee", task.getAssignee());
            taskInfo.put("createTime", task.getCreateTime());
            taskInfo.put("processInstanceId", task.getProcessInstanceId());
            taskInfo.put("processDefinitionId", task.getProcessDefinitionId());
            taskInfo.put("taskDefinitionKey", task.getTaskDefinitionKey());

            // Extraire l'ID du document depuis le processInstanceId
            String processInstanceId = task.getProcessInstanceId();
            if (processInstanceId != null && processInstanceId.contains("|")) {
                String[] parts = processInstanceId.split("\\|");
                if (parts.length > 0) {
                    try {
                        taskInfo.put("documentId", Long.parseLong(parts[0]));
                    } catch (NumberFormatException e) {
                        taskInfo.put("documentId", null);
                    }
                }
            }

            taskList.add(taskInfo);
        }

        Map<String, Object> response = new HashMap<>();
        response.put("count", taskList.size());
        response.put("tasks", taskList);

        return ResponseEntity.ok(ApiResponse.success(response, "Tâches récupérées avec succès"));
    }

    /**
     * Récupérer les détails d'une tâche spécifique
     */
    @GetMapping("/tasks/{taskId}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getTaskDetails(@PathVariable String taskId) {
        Task task = taskService.createTaskQuery().taskId(taskId).singleResult();

        if (task == null) {
            return ResponseEntity.status(404).body(ApiResponse.error("Tâche non trouvée", 404));
        }

        Map<String, Object> taskInfo = new HashMap<>();
        taskInfo.put("id", task.getId());
        taskInfo.put("name", task.getName());
        taskInfo.put("assignee", task.getAssignee());
        taskInfo.put("createTime", task.getCreateTime());
        taskInfo.put("description", task.getDescription());
        taskInfo.put("processInstanceId", task.getProcessInstanceId());
        taskInfo.put("processDefinitionId", task.getProcessDefinitionId());

        return ResponseEntity.ok(ApiResponse.success(taskInfo, "Détails de la tâche"));
    }
}