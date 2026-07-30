// frontend/src/services/permission.service.ts

import api from './api';
import { PermissionRequest, PermissionFiltres } from '@/types/permission.types';

export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
    statusCode: number;
}

export const permissionService = {
    // 🔥 Récupérer toutes les demandes
    async getAllPermissions(filtres?: PermissionFiltres): Promise<PermissionRequest[]> {
        try {
            const params = new URLSearchParams();
            if (filtres?.search) params.append('search', filtres.search);
            if (filtres?.statut) params.append('statut', filtres.statut);
            if (filtres?.dateDebut) params.append('dateDebut', filtres.dateDebut);
            if (filtres?.dateFin) params.append('dateFin', filtres.dateFin);

            const response = await api.get<ApiResponse<PermissionRequest[]>>(
                `/permissions?${params.toString()}`
            );
            return response.data.data || [];
        } catch (error) {
            console.error('❌ Erreur chargement permissions:', error);
            // 🔥 En cas d'erreur, retourner un tableau vide
            return [];
        }
    },

    // 🔥 Récupérer une demande par ID
    async getPermissionById(id: number): Promise<PermissionRequest> {
        const response = await api.get<ApiResponse<PermissionRequest>>(`/permissions/${id}`);
        return response.data.data;
    },

    // 🔥 Créer une nouvelle demande
    async createPermission(data: PermissionRequest): Promise<PermissionRequest> {
        const response = await api.post<ApiResponse<PermissionRequest>>('/permissions', data);
        return response.data.data;
    },

    // 🔥 Mettre à jour une demande
    async updatePermission(id: number, data: PermissionRequest): Promise<PermissionRequest> {
        const response = await api.put<ApiResponse<PermissionRequest>>(`/permissions/${id}`, data);
        return response.data.data;
    },

    // 🔥 Supprimer une demande
    async deletePermission(id: number): Promise<void> {
        await api.delete(`/permissions/${id}`);
    },

    // 🔥 Approuver une demande
    async approuverPermission(id: number, commentaire?: string): Promise<PermissionRequest> {
        const response = await api.post<ApiResponse<PermissionRequest>>(`/permissions/${id}/approuver`, { commentaire });
        return response.data.data;
    },

    // 🔥 Refuser une demande
    async refuserPermission(id: number, motif?: string): Promise<PermissionRequest> {
        const response = await api.post<ApiResponse<PermissionRequest>>(`/permissions/${id}/refuser`, { motif });
        return response.data.data;
    },

    // 🔥 Annuler une demande
    async annulerPermission(id: number): Promise<PermissionRequest> {
        const response = await api.post<ApiResponse<PermissionRequest>>(`/permissions/${id}/annuler`);
        return response.data.data;
    }
};