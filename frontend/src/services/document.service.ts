// frontend/src/services/document.service.ts
import api from './api';

export interface Document {
    id: number;
    reference: string;
    titre: string;
    description: string;
    contenu: string;
    etat: string;
    categorie: string;
    motCle: string;
    dateCreation: string;
    cheminFichierOriginal?: string;
    cheminPdf?: string;
    signatureElectronique?: string;
    cachetAppose?: string;
    signatureChef?: string;
    dateSignatureChef?: string;
    commentaireChef?: string;
    signatureDirecteur?: string;
    dateSignatureDirecteur?: string;
    commentaireDirecteur?: string;
    dateSignature?: string;
    dateValidation?: string;
    motifRejet?: string;
    dateRejet?: string;
    createur: { id: number; username: string; nom: string; prenom: string };
}

export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
    statusCode: number;
}

export const documentService = {
    async getAllDocuments(): Promise<Document[]> {
        const response = await api.get<ApiResponse<Document[]>>('/documents/recherche');
        return response.data.data;
    },

    async getDocumentById(id: number): Promise<Document> {
        const response = await api.get<ApiResponse<Document>>(`/documents/${id}`);
        return response.data.data;
    },

    async createDocument(document: FormData): Promise<Document> {
        const response = await api.post<ApiResponse<Document>>('/documents/creer', document);
        return response.data.data;
    },

    async updateDocument(id: number, document: FormData): Promise<Document> {
        const response = await api.put<ApiResponse<Document>>(`/documents/${id}`, document);
        return response.data.data;
    },

    async deleteDocument(id: number): Promise<void> {
        await api.delete(`/documents/${id}`);
    },

    async soumettreWorkflow(id: number): Promise<Document> {
        const response = await api.post<ApiResponse<Document>>(`/documents/${id}/soumettre-workflow`);
        return response.data.data;
    },

    /**
     * Soumettre un document à un destinataire spécifique
     */
    async soumettreApprobation(id: number, destinataireId: number, commentaire?: string): Promise<Document> {
        const response = await api.post<ApiResponse<Document>>(`/documents/${id}/soumettre`, {
            destinataireId,
            commentaire
        });
        return response.data.data;
    },

    async downloadDocument(id: number): Promise<Blob> {
        const response = await api.get(`/documents/${id}/download`, { responseType: 'blob' });
        return response.data;
    },

    async downloadPdf(id: number): Promise<Blob> {
        const response = await api.get(`/documents/${id}/download-pdf`, { responseType: 'blob' });
        return response.data;
    },

    async restaurerDocument(id: number): Promise<Document> {
        const response = await api.post<ApiResponse<Document>>(`/documents/${id}/restaurer`);
        return response.data.data;
    },

    async deleteDocumentPermanent(id: number): Promise<void> {
        await api.delete(`/documents/${id}/permanent`);
    },

    async archiverDocument(id: number): Promise<Document> {
        const response = await api.post<ApiResponse<Document>>(`/documents/${id}/archiver`);
        return response.data.data;
    },

    async ajouterCachet(id: number, cachet: string): Promise<Document> {
        const response = await api.post<ApiResponse<Document>>(`/documents/${id}/cachet`, { cachet });
        return response.data.data;
    },

    async uploadScan(id: number, file: File): Promise<Document> {
        const formData = new FormData();
        formData.append('file', file);
        const response = await api.post<ApiResponse<Document>>(`/documents/${id}/scan`, formData);
        return response.data.data;
    },

    async exporterDocument(id: number, format: string): Promise<string> {
        const response = await api.post<ApiResponse<string>>(`/documents/${id}/exporter?format=${format}`);
        return response.data.data;
    },

    async ajouterSignature(id: number, signature: string): Promise<Document> {
        const response = await api.post<ApiResponse<Document>>(`/documents/${id}/signature`, { signature });
        return response.data.data;
    },

    async getHistorique(id: number): Promise<any[]> {
        const response = await api.get<ApiResponse<any[]>>(`/documents/${id}/historique`);
        return response.data.data;
    }
};