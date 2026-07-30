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

// 🔥 Mapping des catégories d'archives avec nouvelles entrées
export const archiveCategories: ArchiveCategory[] = [
    // 📥 Courriers arrivés archivés
    {
        id: 'courriers-arrives-archives',
        label: 'Courriers arrivés',
        icon: '📥',
        description: 'Courriers arrivés archivés',
        code: 'COURRIER_ARRIVE'
    },
    // 📤 Courriers départ archivés
    {
        id: 'courriers-depart-archives',
        label: 'Courriers départ',
        icon: '📤',
        description: 'Courriers départ archivés',
        code: 'COURRIER_DEPART'
    },
    // 📋 Rapport réunion personnel
    {
        id: 'rapport-reunion-personnel',
        label: 'Rapport réunion personnel',
        icon: '📋',
        description: 'Comptes-rendus de réunions personnelles',
        code: 'RAPPORT_REUNION'
    },
    // 📊 PSN
    {
        id: 'psn',
        label: 'PSN',
        icon: '📊',
        description: 'Plans de sauvegarde et de continuité',
        code: 'PSN'
    },
    // 📈 PSE
    {
        id: 'pse',
        label: 'PSE',
        icon: '📈',
        description: 'Plans de sauvegarde de l\'emploi',
        code: 'PSE'
    },
    // 📅 Rapport annuelle
    {
        id: 'rapport-annuelle',
        label: 'Rapport annuelle',
        icon: '📅',
        description: 'Rapports annuels d\'activité',
        code: 'RAPPORT_ANNUEL'
    },
    // 📑 PTA
    {
        id: 'pta',
        label: 'PTA',
        icon: '📑',
        description: 'Plans de travail annuels',
        code: 'PTA'
    },
    // 📣 Rapport Campagne
    {
        id: 'rapport-campagne',
        label: 'Rapport Campagne',
        icon: '📣',
        description: 'Rapports de campagne',
        code: 'RAPPORT_CAMPAGNE'
    },
    // 📁 Autres rapports
    {
        id: 'autres-rapports',
        label: 'Autres rapports',
        icon: '📁',
        description: 'Autres types de rapports',
        code: 'AUTRES_RAPPORTS'
    },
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

    async restoreArchive(id: number): Promise<Document> {
        const response = await api.post<ApiResponse<Document>>(`/documents/archives/${id}/restaurer`);
        return response.data.data;
    },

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