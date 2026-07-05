export interface User {
  id: number;
  username: string;
  nom: string;
  prenom: string;
  email: string;
  matricule?: string;
  niveauHierarchique: number;
  superieurId?: number;
  roles: string[];
  actif: boolean;
}

export interface Document {
  id: number;
  reference: string;
  titre: string;
  description: string;
  contenu: string;
  etat: string;
  cheminFichierOriginal?: string;
  cheminPdf?: string;
  typeFichier?: string;
  tailleFichier?: number;
  categorie?: string;
  createur: User;
  dateCreation: string;
  approbateurN1?: User;
  dateApprobationN1?: string;
  commentaireN1?: string;
  approbateurN2?: User;
  dateApprobationN2?: string;
  commentaireN2?: string;
  signatureElectronique?: string;
  cachetAppose?: string;
  dateSignature?: string;
  archiveur?: User;
  dateArchivage?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  username: string;
  role: string;
  message: string;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  statusCode: number;
}