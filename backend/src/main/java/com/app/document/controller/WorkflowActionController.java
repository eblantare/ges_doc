package com.app.document.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.camunda.bpm.engine.TaskService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import com.app.document.dto.ApiResponse;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/workflow/actions")
@RequiredArgsConstructor
@Slf4j
public class WorkflowActionController {

    private final TaskService taskService;

    /**
     * Action du Chef de bureau
     */
    @PostMapping("/chef-bureau/{taskId}")
    @PreAuthorize("hasAnyRole('CHEF_BUREAU', 'ADMIN')")
    public ResponseEntity<ApiResponse<Void>> chefBureauAction(
            @PathVariable String taskId,
            @RequestBody Map<String, Object> request,
            @AuthenticationPrincipal UserDetails userDetails) {

        boolean conforme = (boolean) request.getOrDefault("conforme", false);
        String observations = (String) request.get("observations");

        Map<String, Object> variables = new HashMap<>();
        variables.put("conforme", conforme);
        variables.put("observationsChefBureau", observations);

        taskService.complete(taskId, variables);
        log.info("Action Chef bureau: {} - Conforme: {}", userDetails.getUsername(), conforme);

        return ResponseEntity.ok(ApiResponse.success(null, "Action effectuée avec succès"));
    }

    /**
     * Action du Chef de service
     */
    @PostMapping("/chef-service/{taskId}")
    @PreAuthorize("hasAnyRole('CHEF_SERVICE', 'ADMIN')")
    public ResponseEntity<ApiResponse<Void>> chefServiceAction(
            @PathVariable String taskId,
            @RequestBody Map<String, Object> request,
            @AuthenticationPrincipal UserDetails userDetails) {

        boolean approuve = (boolean) request.getOrDefault("approuve", false);
        String commentaire = (String) request.get("commentaire");

        Map<String, Object> variables = new HashMap<>();
        variables.put("approuveService", approuve);
        variables.put("commentaireService", commentaire);

        taskService.complete(taskId, variables);
        log.info("Action Chef service: {} - Approuvé: {}", userDetails.getUsername(), approuve);

        return ResponseEntity.ok(ApiResponse.success(null, "Action effectuée avec succès"));
    }

    /**
     * Action du Directeur
     */
    @PostMapping("/directeur/{taskId}")
    @PreAuthorize("hasAnyRole('DIRECTEUR', 'ADMIN')")
    public ResponseEntity<ApiResponse<Void>> directeurAction(
            @PathVariable String taskId,
            @RequestBody Map<String, Object> request,
            @AuthenticationPrincipal UserDetails userDetails) {

        boolean valider = (boolean) request.getOrDefault("valider", false);
        String signature = (String) request.get("signature");
        String cachet = (String) request.get("cachet");
        String commentaire = (String) request.get("commentaire");

        Map<String, Object> variables = new HashMap<>();
        variables.put("valide", valider);
        variables.put("signatureDirecteur", signature);
        variables.put("cachetDirecteur", cachet);
        variables.put("commentaireDirecteur", commentaire);
        variables.put("dateAvis", java.time.LocalDateTime.now().toString());

        taskService.complete(taskId, variables);
        log.info("Action Directeur: {} - Validé: {}", userDetails.getUsername(), valider);

        return ResponseEntity.ok(ApiResponse.success(null, "Action effectuée avec succès"));
    }

    /**
     * Action du DG
     */
    @PostMapping("/dg/{taskId}")
    @PreAuthorize("hasAnyRole('DG', 'ADMIN')")
    public ResponseEntity<ApiResponse<Void>> dgAction(
            @PathVariable String taskId,
            @RequestBody Map<String, Object> request,
            @AuthenticationPrincipal UserDetails userDetails) {

        boolean approuve = (boolean) request.getOrDefault("approuve", false);
        String signature = (String) request.get("signature");
        String cachetFinal = (String) request.get("cachetFinal");
        String remarques = (String) request.get("remarques");

        Map<String, Object> variables = new HashMap<>();
        variables.put("approuveDG", approuve);
        variables.put("signatureDG", signature);
        variables.put("cachetFinal", cachetFinal);
        variables.put("remarquesDG", remarques);
        variables.put("dateValidation", java.time.LocalDateTime.now().toString());

        taskService.complete(taskId, variables);
        log.info("Action DG: {} - Approuvé: {}", userDetails.getUsername(), approuve);

        return ResponseEntity.ok(ApiResponse.success(null, "Action effectuée avec succès"));
    }

    /**
     * Archivage
     */
    @PostMapping("/archiver/{taskId}")
    @PreAuthorize("hasAnyRole('ARCHIVISTE', 'ADMIN')")
    public ResponseEntity<ApiResponse<Void>> archiver(
            @PathVariable String taskId,
            @RequestBody Map<String, Object> request,
            @AuthenticationPrincipal UserDetails userDetails) {

        String reference = (String) request.get("reference");

        Map<String, Object> variables = new HashMap<>();
        variables.put("referenceArchive", reference);
        variables.put("archivePar", userDetails.getUsername());
        variables.put("dateArchivage", java.time.LocalDateTime.now().toString());

        taskService.complete(taskId, variables);
        log.info("Archivage par: {}", userDetails.getUsername());

        return ResponseEntity.ok(ApiResponse.success(null, "Document archivé avec succès"));
    }
}