// frontend/src/types/permission.types.ts

export interface PermissionRequest {
    id?: number;
    // Administration (optionnels car supprimés du formulaire)
    administration?: string;
    directionService?: string;

    // Identification de l'agent
    nom: string;
    prenom: string;
    matricule: string;
    fonction: string;
    grade?: string;  // Optionnel
    telephone: string;

    // Dates et heures
    dateDepart: string;
    heureDepart: string;
    dateRetour: string;
    heureReprise: string;
    nombreJours?: number;
    nombreHeures?: number;

    // Motif
    motif: string;

    // Pièces justificatives
    piecesJustificatives: {
        certificatMedical: boolean;
        acteMariage: boolean;
        acteNaissance: boolean;
        acteDeces: boolean;
        convocation: boolean;
        autre: boolean;
        autreDescription?: string;
    };

    // Lieu et date
    lieu: string;
    dateDemande: string;

    // Signature
    signatureDemandeur?: string;

    // Avis du supérieur
    avisSuperieur?: 'FAVORABLE' | 'DEFAVORABLE';
    observationsSuperieur?: string;
    nomSuperieur?: string;
    signatureSuperieur?: string;
    dateAvis?: string;

    // Décision finale
    decisionAutorite?: 'ACCORDEE' | 'REFUSEE';
    dureeAccordee?: string;
    nomAutorite?: string;
    qualiteAutorite?: string;
    signatureAutorite?: string;
    cachetAutorite?: string;
    dateDecision?: string;

    // Statut
    statut: 'BROUILLON' | 'SOUMIS' | 'EN_ATTENTE' | 'APPROUVE' | 'REFUSE' | 'ANNULE';

    // Métadonnées
    createdAt?: string;
    updatedAt?: string;
    createurId?: number;
}

export interface PermissionFiltres {
    search?: string;
    statut?: string;
    dateDebut?: string;
    dateFin?: string;
}