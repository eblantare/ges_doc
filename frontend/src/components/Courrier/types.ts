// C:\Users\DELL\Documents\projets\java\gestion-doc\frontend\src\components\Courrier\types.ts

export type CourierStatut =
    | 'BROUILLON'
    | 'RECU'
    | 'EN_ATTENTE'
    | 'EN_TRAITEMENT'
    | 'SOUMIS'
    | 'VALIDE'
    | 'ARCHIVE'
    | 'REJETE'
    | 'RETOURNE'
    | 'TRANSFERE';

export interface CourierArrive {
    id: number;
    dateArrivee: string;
    dateCorrespondance: string;
    numeroCorrespondance: string;
    expediteur: string;
    objet: string;
    serviceDestinataire: string;
    statut: CourierStatut;
    dateCreation: string;
    categorie?: string;
    cheminFichierOriginal?: string;
    traitement?: TraitementData;
    traitementState?: TraitementState;
    motifRetour?: string;
    motifRejet?: string;
    destinataire?: string;
    dateRetour?: string;
    dateTransfert?: string;
    dateArchivage?: string;
}

export interface CourierArriveWithTraitement extends CourierArrive {
    traitement?: TraitementData;
    traitementState?: TraitementState;
}

export interface CourierFormData {
    dateArrivee: string;
    dateCorrespondance: string;
    numeroCorrespondance: string;
    expediteur: string;
    objet: string;
    serviceDestinataire: string;
    fichier?: File | null;
}

// types.ts - Ajouter dans TraitementData
export interface TraitementData {
    arriveLe: string;
    numeroAffecte: string;
    resume: string;
    affecteA: string;
    instructions: string[];
    commentaire: string;
    dateLome: string;
    signature: string;
    motifRetour?: string;
    motifRejet?: string;
    destinataire?: string;
    dateTransfert?: string;
    dateArchivage?: string;
    _action?: 'SOUMISSION_SECRETARIAT' | 'VALIDATION_COORDONATEUR' | 'RETOURNER_DOCUMENT' | 'REJETER_DOCUMENT' | 'TRANSFERER_DOCUMENT' | 'ARCHIVER_DOCUMENT';
}

export interface TraitementState {
    secretariatSubmitted: boolean;
    coordinateurSubmitted: boolean;
    isRetourne?: boolean;
    isRejected?: boolean;
    isTransmis?: boolean;
    isArchived?: boolean;
}