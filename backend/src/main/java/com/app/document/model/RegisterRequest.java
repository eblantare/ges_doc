package com.app.document.model;

import lombok.Data;

@Data
public class RegisterRequest {
    private String username;
    private String password;
    private String nom;
    private String prenom;
    private String email;
}