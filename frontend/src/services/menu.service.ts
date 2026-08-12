// frontend/src/services/menu.service.ts

import api from './api';
import { MenuItem, UserMenu } from '@/types/menu.types';

export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
    statusCode: number;
}

export const menuService = {
    // Récupérer tous les menus disponibles
    async getAllMenus(): Promise<MenuItem[]> {
        const response = await api.get<ApiResponse<MenuItem[]>>('/menus');
        return response.data.data;
    },

    // Récupérer les menus d'un utilisateur
    async getUserMenus(userId: number): Promise<UserMenu> {
        const response = await api.get<ApiResponse<UserMenu>>(`/users/${userId}/menus`);
        return response.data.data;
    },

    // Associer des menus à un utilisateur - Version avec fallback
    async assignMenusToUser(userId: number, menuIds: string[]): Promise<void> {
        console.log(`📤 Assignation des menus à l'utilisateur ${userId}:`, menuIds);

        try {
            // Essayer d'abord avec POST
            await api.post(`/users/${userId}/menus`, { menuIds });
            console.log('✅ Menus assignés avec succès (POST)');
        } catch (error: any) {
            console.warn('⚠️ POST a échoué, tentative avec PUT:', error.message);

            // Fallback avec PUT
            try {
                await api.put(`/users/${userId}/menus`, { menuIds });
                console.log('✅ Menus assignés avec succès (PUT)');
            } catch (fallbackError) {
                console.error('❌ Échec de l\'assignation des menus:', fallbackError);
                throw fallbackError;
            }
        }
    },

    // Récupérer les menus accessibles pour l'utilisateur courant
    async getMyMenus(): Promise<MenuItem[]> {
        try {
            const response = await api.get<ApiResponse<MenuItem[]>>('/users/me/menus');
            return response.data.data || [];
        } catch (error) {
            console.error('❌ Erreur chargement menus:', error);
            return [];
        }
    }
};