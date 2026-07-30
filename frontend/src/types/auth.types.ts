export interface User {
  id: number;
  username: string;
  nom: string;
  prenom: string;
  email: string;
  roles: string[];
  telephone?: string;      // 🔥 AJOUTÉ
  matricule?: string;       // 🔥 AJOUTÉ
  fonction?: string;        // 🔥 AJOUTÉ
  grade?: string;           // 🔥 AJOUTÉ
  createdAt?: string;
  updatedAt?: string;
  actif: boolean;
  token?: string;
  niveauHierarchique?: number;
  superieurId?: number;
}

export interface LoginResponse {
  id: number;
  username: string;
  nom: string;
  prenom: string;
  email: string;
  roles?: string[];
  actif: boolean;
  token?: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface VerifyCodeRequest {
  email: string;
  code: string;
}

export interface ResetPasswordRequest {
  email: string;
  code: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ForgotPasswordResponse {
  message: string;
  code?: string;
}