package com.app.document.util;

import com.app.document.model.Document;  // ← Ajouter cet import
import com.app.document.model.DocumentEtat;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

public class DocumentUtils {
    
    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    
    public static String genererReference() {
        String date = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String uuid = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        return "DOC-" + date + "-" + uuid;
    }
    
    public static String formaterDate(LocalDateTime date) {
        if (date == null) return "Non défini";
        return date.format(DATE_FORMATTER);
    }
    
    public static String getEtatLibelle(DocumentEtat etat) {
        if (etat == null) return "Inconnu";
        return etat.getLibelle();
    }
    
    public static boolean isModifiable(Document document) {
        if (document == null) return false;
        return document.getEtat() == DocumentEtat.BROUILLON ||
               document.getEtat() == DocumentEtat.REJETE_CHEF ||
               document.getEtat() == DocumentEtat.REJETE_DIRECTEUR;
    }
    
    public static boolean isSupprimable(Document document) {
        if (document == null) return false;
        return document.getEtat() == DocumentEtat.BROUILLON ||
               document.getEtat() == DocumentEtat.REJETE_CHEF ||
               document.getEtat() == DocumentEtat.REJETE_DIRECTEUR;
    }
    
    public static String nettoyerContenu(String contenu) {
        if (contenu == null) return null;
        return contenu
            .replaceAll("<script", "&lt;script")
            .replaceAll("</script>", "&lt;/script&gt;")
            .replaceAll("javascript:", "javascript&#58;");
    }
}