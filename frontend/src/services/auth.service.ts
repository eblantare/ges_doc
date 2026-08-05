// frontend/src/services/auth.service.ts
import axios from 'axios';
import { LoginCredentials, LoginResponse, User } from '../types/auth.types';
import api from './api';

const API_URL = 'http://localhost:8080/api/auth';

class AuthService {
  private currentUser: User | null = null;

  constructor() {
    this.loadUserFromStorage();
  }

  private loadUserFromStorage() {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        this.currentUser = JSON.parse(storedUser);
        console.log('AuthService - Utilisateur chargé:', this.currentUser);
      } catch {
        localStorage.removeItem('user');
      }
    }
  }

  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    console.log('AuthService - Tentative de connexion:', credentials.username);

    const response = await axios.post(`${API_URL}/login`, credentials, {
      withCredentials: true
    });

    console.log('AuthService - Réponse brute:', response.data);

    if (response.data && response.data.id) {
      let rolesArray: string[] = [];
      if (response.data.roles && Array.isArray(response.data.roles)) {
        rolesArray = response.data.roles;
      } else if (response.data.role) {
        rolesArray = [response.data.role];
      } else if (typeof response.data.roles === 'string') {
        rolesArray = [response.data.roles];
      }

      const user: User = {
        id: response.data.id,
        username: response.data.username,
        nom: response.data.nom,
        prenom: response.data.prenom,
        email: response.data.email,
        roles: rolesArray,
        actif: response.data.actif
      };

      console.log('AuthService - Utilisateur stocké avec rôles:', user);
      console.log('AuthService - Rôles final:', rolesArray);

      localStorage.setItem('user', JSON.stringify(user));
      this.currentUser = user;
    }

    return response.data;
  }

  logout(): void {
    localStorage.removeItem('user');
    this.currentUser = null;
    window.location.href = '/login';
  }

  getCurrentUser(): User | null {
    if (!this.currentUser) {
      this.loadUserFromStorage();
    }
    return this.currentUser;
  }

  isAuthenticated(): boolean {
    const user = this.getCurrentUser();
    return user !== null;
  }

  async refreshUser(): Promise<void> {
    try {
      const response = await api.get('/users/me');
      if (response.data.success) {
        const currentUser = this.getCurrentUser();
        if (currentUser) {
          const updatedUser = {
            ...currentUser,
            ...response.data.data
          };
          localStorage.setItem('user', JSON.stringify(updatedUser));
          this.currentUser = updatedUser;
          console.log('✅ Utilisateur rafraîchi:', updatedUser);
        }
      }
    } catch (error) {
      console.error('Erreur lors du rafraîchissement de l\'utilisateur:', error);
    }
  }

  // ============================================================
  // ✅ NOUVELLES MÉTHODES AJOUTÉES POUR "MOT DE PASSE OUBLIÉ"
  // ============================================================

  /**
   * Demande l'envoi d'un code de vérification pour réinitialiser le mot de passe
   * @param email L'adresse email de l'utilisateur
   */
  async forgotPassword(email: string): Promise<{ message: string }> {
    const response = await axios.post(`${API_URL}/forgot-password`, { email });
    return response.data;
  }

  /**
   * Vérifie si le code de réinitialisation est valide
   * @param email L'adresse email de l'utilisateur
   * @param code Le code à 6 chiffres reçu
   */
  async verifyCode(email: string, code: string): Promise<{ success: boolean }> {
    const response = await axios.post(`${API_URL}/verify-code`, { email, code });
    return response.data;
  }

  /**
   * Réinitialise le mot de passe avec le code validé
   * @param email L'adresse email de l'utilisateur
   * @param code Le code à 6 chiffres
   * @param newPassword Le nouveau mot de passe
   * @param confirmPassword La confirmation du mot de passe
   */
  async resetPassword(
      email: string,
      code: string,
      newPassword: string,
      confirmPassword: string
  ): Promise<{ message: string }> {
    const response = await axios.post(`${API_URL}/reset-password`, {
      email,
      code,
      newPassword,
      confirmPassword
    });
    return response.data;
  }
}

export default new AuthService();