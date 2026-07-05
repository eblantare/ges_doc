package com.app.document.util;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import com.app.document.model.User;
import com.app.document.model.Document;  // ← Ajouter cet import

public class SecurityUtils {
    
    /**
     * Récupérer l'utilisateur connecté actuellement
     */
    public static String getCurrentUsername() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            return null;
        }
        
        Object principal = authentication.getPrincipal();
        if (principal instanceof UserDetails) {
            return ((UserDetails) principal).getUsername();
        }
        
        return principal.toString();
    }
    
    /**
     * Récupérer l'utilisateur connecté
     */
    public static User getCurrentUser() {
        String username = getCurrentUsername();
        if (username == null) return null;
        
        // Note: Cette méthode nécessite d'injecter UserRepository
        // Pour l'instant, retournons null - à améliorer
        return null;
    }
    
    /**
     * Vérifier si l'utilisateur a un rôle spécifique
     */
    public static boolean hasRole(String role) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null) return false;
        
        return authentication.getAuthorities().stream()
            .anyMatch(auth -> auth.getAuthority().equals("ROLE_" + role));
    }
    
    /**
     * Vérifier si l'utilisateur actuel est le créateur du document
     */
    public static boolean isCreator(Document document) {
        if (document == null) return false;
        String currentUser = getCurrentUsername();
        if (currentUser == null) return false;
        
        return document.getCreateur() != null && 
               document.getCreateur().getUsername().equals(currentUser);
    }
    
    /**
     * Vérifier si l'utilisateur actuel est l'approbateur N1
     */
    public static boolean isApprobateurN1(Document document) {
        if (document == null) return false;
        String currentUser = getCurrentUsername();
        if (currentUser == null) return false;
        
        return document.getApprobateurN1() != null && 
               document.getApprobateurN1().getUsername().equals(currentUser);
    }
    
    /**
     * Vérifier si l'utilisateur actuel est l'approbateur N2
     */
    public static boolean isApprobateurN2(Document document) {
        if (document == null) return false;
        String currentUser = getCurrentUsername();
        if (currentUser == null) return false;
        
        return document.getApprobateurN2() != null && 
               document.getApprobateurN2().getUsername().equals(currentUser);
    }
}