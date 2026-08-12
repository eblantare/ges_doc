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
        try {
            const response = await api.get<ApiResponse<Document[]>>('/documents/recherche');
            console.log('📄 getAllDocuments - documents:', response.data.data?.length || 0);
            return response.data.data || [];
        } catch (error) {
            console.error('❌ Erreur getAllDocuments:', error);
            return [];
        }
    },

    async getDocumentById(id: number): Promise<Document> {
        console.log('📄 getDocumentById - ID:', id);
        const response = await api.get<ApiResponse<Document>>(`/documents/${id}`);
        console.log('📄 Document récupéré:', response.data.data);
        return response.data.data;
    },

    // 🔥 Pour les ordres de mission
    async createDocument(document: FormData): Promise<Document> {
        console.log('📤 createDocument (Ordre de mission)');
        const response = await api.post<ApiResponse<Document>>('/documents/ordres-mission', document, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        console.log('✅ Document créé:', response.data.data);
        return response.data.data;
    },

    // 🔥 NOUVEAU : Pour les courriers arrivés et autres documents génériques
    async createGenericDocument(document: FormData): Promise<Document> {
        console.log('📤 createGenericDocument');
        const response = await api.post<ApiResponse<Document>>('/documents/creer', document, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        console.log('✅ Document créé:', response.data.data);
        return response.data.data;
    },

    // 🔥 Pour les lettres d'invitation
    async createLettreInvitation(document: FormData): Promise<Document> {
        console.log('📤 createLettreInvitation');
        const response = await api.post<ApiResponse<Document>>('/documents/lettres-invitation', document, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        console.log('✅ Lettre d\'invitation créée:', response.data.data);
        return response.data.data;
    },

    async updateDocument(id: number, document: FormData): Promise<Document> {
        console.log('========================================');
        console.log('📤 updateDocument - ID:', id);

        console.log('📤 Contenu du FormData:');
        for (const pair of document.entries()) {
            console.log('  -', pair[0], '=', pair[1]);
        }
        console.log('========================================');

        const response = await api.put<ApiResponse<Document>>(`/documents/${id}`, document, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });

        console.log('✅ Réponse du backend:', response.data);
        console.log('✅ STATUT RETOURNÉ:', response.data.data?.etat);
        console.log('========================================');

        return response.data.data;
    },

    async deleteDocument(id: number): Promise<void> {
        await api.delete(`/documents/${id}`);
    },

    async soumettreWorkflow(id: number, destinataires?: string[]): Promise<Document> {
        const payload = destinataires ? { destinataires } : {};
        const response = await api.post<ApiResponse<Document>>(`/documents/${id}/soumettre-workflow`, payload);
        return response.data.data;
    },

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
    },

    // 🔥 Méthode pour soumettre avec les emails saisis dans le modal
    async soumettreWorkflowWithEmails(id: number, emails: Record<string, string>): Promise<Document> {
        const response = await api.post<ApiResponse<Document>>(`/documents/${id}/soumettre-workflow`, emails);
        return response.data.data;
    }
};