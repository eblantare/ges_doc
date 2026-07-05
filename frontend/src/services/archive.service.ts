// frontend/src/services/archive.service.ts
import api from './api';
import { Document } from './document.service';

export interface ArchiveCategory {
    id: string;
    label: string;
    icon: string;
    description: string;
    code: string;
}

export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
    statusCode: number;
}

// Mapping des catégories d'archives
export const archiveCategories: ArchiveCategory[] = [
    { id: 'rapport-reunion-personnel', label: 'Rapport réunion personnel', icon: '📋', description: 'Comptes-rendus de réunions personnelles', code: 'RAPPORT_REUNION' },
    { id: 'psn', label: 'PSN', icon: '📊', description: 'Plans de sauvegarde et de continuité', code: 'PSN' },
    { id: 'pse', label: 'PSE', icon: '📈', description: 'Plans de sauvegarde de l\'emploi', code: 'PSE' },
    { id: 'rapport-annuelle', label: 'Rapport annuelle', icon: '📅', description: 'Rapports annuels d\'activité', code: 'RAPPORT_ANNUEL' },
    { id: 'pta', label: 'PTA', icon: '📑', description: 'Plans de travail annuels', code: 'PTA' },
    { id: 'rapport-campagne', label: 'Rapport Campagne', icon: '📣', description: 'Rapports de campagne', code: 'RAPPORT_CAMPAGNE' },
    { id: 'autres-rapports', label: 'Autres rapports', icon: '📁', description: 'Autres types de rapports', code: 'AUTRES_RAPPORTS' },
];

export const archiveService = {
    async getArchivesByCategory(categoryCode: string): Promise<Document[]> {
        const response = await api.get<ApiResponse<Document[]>>(
            `/documents/archives/categorie/${categoryCode}`
        );
        return response.data.data;
    },

    async getAllArchives(): Promise<Document[]> {
        const response = await api.get<ApiResponse<Document[]>>('/documents/archives');
        return response.data.data;
    },

    async uploadArchiveDocument(
        categoryCode: string,
        data: {
            titre: string;
            description: string;
            contenu: string;
            motCle: string;
            fichier: File;
        }
    ): Promise<Document> {
        const formData = new FormData();
        formData.append('titre', data.titre);
        formData.append('description', data.description || '');
        formData.append('contenu', data.contenu || `<p>Document archivé : ${data.titre}</p>`);
        formData.append('categorie', categoryCode);
        formData.append('motCle', data.motCle || '');
        formData.append('fichier', data.fichier);

        const response = await api.post<ApiResponse<Document>>(
            `/documents/archives/upload/${categoryCode}`,
            formData
        );
        return response.data.data;
    },

    async deleteArchivePermanent(id: number): Promise<void> {
        await api.delete(`/documents/archives/${id}/permanent`);
    },

    /**
     * ✅ NOUVELLE MÉTHODE : Restaurer avec copie
     */
    async restoreArchive(id: number): Promise<Document> {
        const response = await api.post<ApiResponse<Document>>(`/documents/archives/${id}/restaurer`);
        return response.data.data;
    },

    /**
     * ✅ NOUVELLE MÉTHODE : Créer une copie avant restauration
     */
    async copyAndRestoreArchive(id: number): Promise<{ original: Document; copy: Document }> {
        const response = await api.post<ApiResponse<{ original: Document; copy: Document }>>(
            `/documents/archives/${id}/copier-restaurer`
        );
        return response.data.data;
    },

    async exportArchives(categoryCode: string): Promise<Blob> {
        const response = await api.get(`/documents/archives/${categoryCode}/export`, {
            responseType: 'blob'
        });
        return response.data;
    }
};