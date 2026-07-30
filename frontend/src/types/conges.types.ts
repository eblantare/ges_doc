// frontend/src/types/conges.types.ts

export interface CongeRequest {
    id?: number;
    // Administration
    ministere: string;
    direction: string;
    service: string;

    // Informations sur l'agent
    nom: string;
    prenom: string;
    matricule: string;
    grade: string;
    fonction: string;
    telephone: string;

    // Nature du congé
    nature: 'ADMINISTRATIF' | 'MATERNITE' | 'PATERNITE' | 'MALADIE' | 'CONVALESCENCE' | 'AFFAIRES_PERSONNELLES' | 'EXAMEN' | 'AUTRE';
    autreNature?: string;

    // Période demandée
    dateDebut: string;
    dateFin: string;
    nombreJours: number;

    // Adresse pendant le congé
    adresse: string;
    telephoneAdresse: string;

    // Motif
    motif: string;

    // Pièces jointes
    piecesJointes: {
        acteNomination: boolean;
        attestationPremierePriseService: boolean;
        attestationDernierConge: boolean;
        certificatMedical: boolean;
        autre: boolean;
        autreDescription?: string;
    };

    // Lieu et date
    lieu: string;
    dateDemande: string;

    // Signature
    signatureInteresse?: string;

    // Avis du chef de service
    avisChef?: 'FAVORABLE' | 'DEFAVORABLE';
    observationsChef?: string;
    nomChef?: string;
    signatureChef?: string;

    // Avis du Directeur
    avisDirecteur?: 'FAVORABLE' | 'DEFAVORABLE';
    nomDirecteur?: string;
    signatureDirecteur?: string;

    // Décision finale
    decisionAutorite?: 'ACCORDE' | 'REFUSE';
    dureeAccordee?: string;
    dateDecision?: string;
    nomAutorite?: string;
    signatureAutorite?: string;
    cachetAutorite?: string;

    // Statut
    statut: 'BROUILLON' | 'SOUMIS' | 'EN_ATTENTE' | 'APPROUVE' | 'REFUSE' | 'ANNULE';

    // Métadonnées
    createdAt?: string;
    updatedAt?: string;
    createurId?: number;
    nomCreateur?: string;
}

export interface CongeFiltres {
    search?: string;
    statut?: string;
    nature?: string;
    dateDebut?: string;
    dateFin?: string;
}