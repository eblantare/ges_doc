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
        // 🔥 CORRECTION : Enlever /api
        const response = await api.get<ApiResponse<MenuItem[]>>('/menus');
        return response.data.data;
    },

    // Récupérer les menus d'un utilisateur
    async getUserMenus(userId: number): Promise<UserMenu> {
        // 🔥 CORRECTION : Enlever /api
        const response = await api.get<ApiResponse<UserMenu>>(`/users/${userId}/menus`);
        return response.data.data;
    },

    // Associer des menus à un utilisateur
    async assignMenusToUser(userId: number, menuIds: string[]): Promise<void> {
        // 🔥 CORRECTION : Enlever /api
        await api.post(`/users/${userId}/menus`, { menuIds });
    },

    // Récupérer les menus accessibles pour l'utilisateur courant
    async getMyMenus(): Promise<MenuItem[]> {
        try {
            // 🔥 CORRECTION : Enlever /api
            const response = await api.get<ApiResponse<MenuItem[]>>('/users/me/menus');
            return response.data.data || [];
        } catch (error) {
            console.error('❌ Erreur chargement menus:', error);
            return [];
        }
    }
};