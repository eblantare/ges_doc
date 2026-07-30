// frontend/src/services/conge.service.ts

import api from './api';
import { CongeRequest, CongeFiltres } from '@/types/conges.types';

export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
    statusCode: number;
}

export const congeService = {
    async getAllConges(filtres?: CongeFiltres): Promise<CongeRequest[]> {
        try {
            const params = new URLSearchParams();
            if (filtres?.search) params.append('search', filtres.search);
            if (filtres?.statut) params.append('statut', filtres.statut);
            if (filtres?.nature) params.append('nature', filtres.nature);
            if (filtres?.dateDebut) params.append('dateDebut', filtres.dateDebut);
            if (filtres?.dateFin) params.append('dateFin', filtres.dateFin);

            const response = await api.get<ApiResponse<CongeRequest[]>>('/conges', {
                params: params
            });

            if (response.data && response.data.success) {
                return response.data.data || [];
            }

            console.warn('Réponse API sans succès:', response.data);
            return [];
        } catch (error: any) {
            console.error('❌ Erreur chargement congés:', error);
            return [];
        }
    },

    async getCongeById(id: number): Promise<CongeRequest> {
        try {
            const response = await api.get<ApiResponse<CongeRequest>>(`/conges/${id}`);
            const data = response.data.data;
            if (data && !data.piecesJointes) {
                data.piecesJointes = {
                    acteNomination: false,
                    attestationPremierePriseService: false,
                    attestationDernierConge: false,
                    certificatMedical: false,
                    autre: false,
                };
            }
            return data;
        } catch (error) {
            console.error('❌ Erreur chargement congé:', error);
            throw error;
        }
    },

    async createConge(data: CongeRequest): Promise<CongeRequest> {
        try {
            console.log('📝 Création d\'un congé:', data);
            const response = await api.post<ApiResponse<CongeRequest>>('/conges', data);
            console.log('✅ Réponse création:', response.data);
            return response.data.data;
        } catch (error) {
            console.error('❌ Erreur création congé:', error);
            throw error;
        }
    },

    async updateConge(id: number, data: CongeRequest): Promise<CongeRequest> {
        try {
            console.log(`🔄 Mise à jour du congé ${id}:`, data);
            const response = await api.put<ApiResponse<CongeRequest>>(`/conges/${id}`, data);
            console.log('✅ Réponse mise à jour:', response.data);
            return response.data.data;
        } catch (error) {
            console.error('❌ Erreur mise à jour congé:', error);
            throw error;
        }
    },

    async deleteConge(id: number): Promise<void> {
        try {
            await api.delete(`/conges/${id}`);
        } catch (error) {
            console.error('❌ Erreur suppression congé:', error);
            throw error;
        }
    },

    async soumettreConge(id: number): Promise<CongeRequest> {
        try {
            const response = await api.post<ApiResponse<CongeRequest>>(`/conges/${id}/soumettre`);
            return response.data.data;
        } catch (error) {
            console.error('❌ Erreur soumission congé:', error);
            throw error;
        }
    },

    async approuverConge(id: number, commentaire?: string): Promise<CongeRequest> {
        try {
            const response = await api.post<ApiResponse<CongeRequest>>(`/conges/${id}/approuver`, { commentaire });
            return response.data.data;
        } catch (error) {
            console.error('❌ Erreur approbation congé:', error);
            throw error;
        }
    },

    async refuserConge(id: number, motif?: string): Promise<CongeRequest> {
        try {
            const response = await api.post<ApiResponse<CongeRequest>>(`/conges/${id}/refuser`, { motif });
            return response.data.data;
        } catch (error) {
            console.error('❌ Erreur refus congé:', error);
            throw error;
        }
    },

    async annulerConge(id: number): Promise<CongeRequest> {
        try {
            const response = await api.post<ApiResponse<CongeRequest>>(`/conges/${id}/annuler`);
            return response.data.data;
        } catch (error) {
            console.error('❌ Erreur annulation congé:', error);
            throw error;
        }
    }
};