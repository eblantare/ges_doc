// frontend/src/services/signature.service.ts
import api from './api';
import { Document } from './document.service';

export interface SignatureRequest {
    documentId: number;
    signature: string; // Base64 de la signature
    commentaire?: string;
}

export interface ValidationRequest {
    documentId: number;
    valide: boolean;
    commentaire?: string;
    signature?: string;
}

export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
    statusCode: number;
}

export const signatureService = {
    /**
     * Récupérer la signature actuelle d'un document
     */
    async getSignature(documentId: number): Promise<{ signature: string; date: string }> {
        const response = await api.get<ApiResponse<{ signature: string; date: string }>>(
            `/documents/${documentId}/signature`
        );
        return response.data.data;
    },

    /**
     * Ajouter une signature (Chef ou Directeur)
     */
    async ajouterSignature(documentId: number, signature: string, commentaire?: string): Promise<Document> {
        const response = await api.post<ApiResponse<Document>>(
            `/documents/${documentId}/signature`,
            { signature, commentaire }
        );
        return response.data.data;
    },

    /**
     * Valider ou rejeter un document
     */
    async validerDocument(documentId: number, data: {
        valide: boolean;
        commentaire?: string;
        signature?: string;
    }): Promise<Document> {
        const response = await api.post<ApiResponse<Document>>(
            `/documents/${documentId}/valider`,
            data
        );
        return response.data.data;
    },

    /**
     * Vérifier si le document est signé
     */
    async isDocumentSigned(documentId: number): Promise<boolean> {
        const response = await api.get<ApiResponse<boolean>>(
            `/documents/${documentId}/est-signe`
        );
        return response.data.data;
    },

    /**
     * Récupérer l'historique des signatures
     */
    async getSignatureHistory(documentId: number): Promise<{
        id: number;
        utilisateur: string;
        action: string;
        date: string;
        commentaire?: string;
    }[]> {
        const response = await api.get<ApiResponse<any[]>>(
            `/documents/${documentId}/historique-signatures`
        );
        return response.data.data;
    }
};