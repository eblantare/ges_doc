// frontend/src/services/user.service.ts

import api from './api';

export interface User {
  id: number;
  username: string;
  nom: string;
  prenom: string;
  email: string;
  actif: boolean;
  roles: string[];
  menuIds?: string[];
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  statusCode: number;
}

export const userService = {
  async getAllUsers(): Promise<User[]> {
    const response = await api.get<ApiResponse<User[]>>('/users');
    return response.data.data;
  },

  async getUserById(id: number): Promise<User> {
    const response = await api.get<ApiResponse<User>>(`/users/${id}`);
    const user = response.data.data;

    // 🔥 Essayer de charger les menus
    try {
      const menusResponse = await api.get<ApiResponse<{ menuIds: string[] }>>(`/users/${id}/menus`);
      if (menusResponse.data?.data?.menuIds) {
        user.menuIds = menusResponse.data.data.menuIds;
      }
    } catch (error) {
      console.warn(`Impossible de charger les menus pour l'utilisateur ${id}:`, error);
      user.menuIds = [];
    }

    return user;
  },

  async getCurrentUser(): Promise<User> {
    const response = await api.get<ApiResponse<User>>('/users/me');
    return response.data.data;
  },

  async createUser(userData: {
    username: string;
    nom: string;
    prenom: string;
    email: string;
    password: string;
    roles: string[];
    actif: boolean;
    menuIds?: string[];
  }): Promise<User> {
    const response = await api.post<ApiResponse<User>>('/users', userData);
    return response.data.data;
  },

  async updateUser(id: number, userData: {
    nom: string;
    prenom: string;
    email: string;
    password?: string;
    roles: string[];
    actif: boolean;
    menuIds?: string[];
  }): Promise<User> {
    const response = await api.put<ApiResponse<User>>(`/users/${id}`, userData);
    return response.data.data;
  },

  async deleteUserPermanently(id: number): Promise<void> {
    await api.delete(`/users/${id}/permanent`);
  },

  async deactivateUser(id: number): Promise<void> {
    await api.patch(`/users/${id}/deactivate`);
  },

  async reactivateUser(id: number): Promise<User> {
    const response = await api.patch<ApiResponse<User>>(`/users/${id}/reactivate`);
    return response.data.data;
  },

  async changePassword(id: number, ancienMotDePasse: string, nouveauMotDePasse: string): Promise<void> {
    await api.post(`/users/${id}/change-password`, {
      ancienMotDePasse,
      nouveauMotDePasse,
      confirmationMotDePasse: nouveauMotDePasse
    });
  },

  async getMyHierarchie(): Promise<User[]> {
    const response = await api.get<ApiResponse<User[]>>('/users/me/hierarchie');
    return response.data.data;
  }
};