package com.app.document.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    public void sendResetCode(String to, String code) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(to);
            message.setSubject("Réinitialisation de mot de passe - Gestion Documentaire");
            message.setText("Bonjour,\n\n"
                    + "Vous avez demandé la réinitialisation de votre mot de passe.\n\n"
                    + "Votre code de vérification est : " + code + "\n\n"
                    + "Ce code est valable 15 minutes.\n\n"
                    + "Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.\n\n"
                    + "Cordialement,\n"
                    + "L'équipe Gestion Documentaire");
            mailSender.send(message);
            log.info("Email envoyé à {}", to);
        } catch (Exception e) {
            log.error("Erreur envoi email: {}", e.getMessage());
        }
    }
}