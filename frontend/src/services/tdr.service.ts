// frontend/src/services/tdr.service.ts

import api from './api';
import { Tdr, TdrFiltres } from '@/types/tdr.types';

export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
    statusCode: number;
}

export const tdrService = {
    async getAllTdrs(filtres?: TdrFiltres): Promise<Tdr[]> {
        try {
            const params = new URLSearchParams();
            if (filtres?.search) params.append('search', filtres.search);
            if (filtres?.statut) params.append('statut', filtres.statut);
            // 🔥 Un seul champ de date côté UI (le TDR n'a qu'une seule date) : on filtre
            // sur toute la journée choisie en dérivant début/fin en interne. Le backend attend
            // un LocalDateTime complet (format ISO.DATE_TIME), pas une simple date.
            if (filtres?.date) {
                params.append('dateDebut', `${filtres.date}T00:00:00`);
                params.append('dateFin', `${filtres.date}T23:59:59`);
            }

            const response = await api.get<ApiResponse<Tdr[]>>('/tdrs', { params });
            return response.data.data || [];
        } catch (error) {
            console.error('❌ Erreur chargement TDR:', error);
            return [];
        }
    },

    async getTdrById(id: number): Promise<Tdr> {
        const response = await api.get<ApiResponse<Tdr>>(`/tdrs/${id}`);
        return response.data.data;
    },

    async createTdr(data: FormData): Promise<Tdr> {
        const response = await api.post<ApiResponse<Tdr>>('/tdrs', data, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data.data;
    },

    async updateTdr(id: number, data: FormData): Promise<Tdr> {
        const response = await api.put<ApiResponse<Tdr>>(`/tdrs/${id}`, data, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data.data;
    },

    async deleteTdr(id: number): Promise<void> {
        await api.delete(`/tdrs/${id}`);
    },

    async soumettreTdr(id: number): Promise<Tdr> {
        const response = await api.post<ApiResponse<Tdr>>(`/tdrs/${id}/soumettre`);
        return response.data.data;
    },

    // 🔥 Finalise réellement la signature côté serveur (statut -> SIGNE). C'est ce qui manquait :
    // sans cet appel, "Signer" ne changeait qu'un état React local qui repartait à zéro
    // à chaque réouverture du document.
    async marquerCommeSigne(id: number): Promise<Tdr> {
        const response = await api.post<ApiResponse<Tdr>>(`/tdrs/${id}/signer`);
        return response.data.data;
    },

    async uploadDocument(id: number, file: File): Promise<Tdr> {
        const formData = new FormData();
        formData.append('document', file);
        const response = await api.post<ApiResponse<Tdr>>(`/tdrs/${id}/document`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data.data;
    },

    // Méthode pour ajouter une signature avec position
    async addSignatureWithPosition(
        id: number,
        signatureData: string,
        x: number,
        y: number,
        width: number,
        height: number
    ): Promise<Tdr> {
        const response = await api.post<ApiResponse<Tdr>>(`/tdrs/${id}/signature`, {
            signature: signatureData,
            x: x,
            y: y,
            width: width,
            height: height
        });
        return response.data.data;
    },

    // 🔥 Méthode pour ajouter un cachet avec position
    async addCachetWithPosition(
        id: number,
        cachetData: string,
        x: number,
        y: number,
        width: number,
        height: number
    ): Promise<Tdr> {
        const response = await api.post<ApiResponse<Tdr>>(`/tdrs/${id}/cachet`, {
            cachet: cachetData,
            x: x,
            y: y,
            width: width,
            height: height
        });
        return response.data.data;
    },

    async addCachet(id: number, cachetData: string): Promise<Tdr> {
        const response = await api.post<ApiResponse<Tdr>>(`/tdrs/${id}/cachet`, {
            cachet: cachetData
        });
        return response.data.data;
    }
};
