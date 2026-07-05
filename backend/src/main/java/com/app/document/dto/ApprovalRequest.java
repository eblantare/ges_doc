package com.app.document.dto;

import lombok.Data;

@Data
public class ApprovalRequest {
    private String commentaire;
    private String signature;
    private String cachet;
    private String motif;  // Pour le rejet
}