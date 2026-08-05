// frontend/src/types/tdr.types.ts

export interface Tdr {
    id?: number;
    titre: string;
    numero: string;
    date: string;
    description?: string;
    responsable?: string;
    statut: 'BROUILLON' | 'EN_COURS' | 'VALIDE' | 'SIGNE' | 'CLOTURE';
    signature?: string;
    cachet?: string;
    // 🔥 Position de la signature et du cachet sur le document (correspond aux champs
    // signatureX/Y/Width/Height et cachetX/Y/Width/Height de l'entité Tdr côté backend).
    // Optionnels : absents/null tant qu'aucune signature/cachet n'a été apposé.
    signatureX?: number;
    signatureY?: number;
    signatureWidth?: number;
    signatureHeight?: number;
    cachetX?: number;
    cachetY?: number;
    cachetWidth?: number;
    cachetHeight?: number;
    documentUrl?: string;
    createdAt?: string;
    updatedAt?: string;
    createurId?: number;
    nomCreateur?: string;
}

export interface TdrFiltres {
    search?: string;
    statut?: string;
    date?: string;
}
