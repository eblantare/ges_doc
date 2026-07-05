// types.ts - Version sans Word/Excel
export type EditMode = 'online' | 'scan' | 'import';

export interface DocumentFormData {
    titre: string;
    description: string;
    contenu: string;
    categorie: string;
    motCle: string;
    fichier: File | null;
    source: string;
}

export interface DocumentPreviewData {
    titre: string;
    description: string;
    contenu: string;
    categorie: string;
    source: string;
}