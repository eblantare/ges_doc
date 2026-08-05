// frontend/src/services/api.ts

import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:8080/api',
    headers: {
        'Content-Type': 'application/json',
    },
    withCredentials: true,
});

// 🔥 Intercepteur pour logger les requêtes
api.interceptors.request.use(
    (config) => {
        console.log('📤 [API] Requête:', config.method?.toUpperCase(), config.url);
        console.log('📤 [API] Données:', config.data);
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        if (config.data instanceof FormData) {
            delete config.headers['Content-Type'];
            console.log('📤 Envoi FormData - Content-Type supprimé');
        }
        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => {
        console.log('📥 [API] Réponse:', response.status, response.config.url);
        return response;
    },
    (error) => {
        console.error('❌ [API] Erreur:', error.response?.status, error.response?.data);
        if (error.response?.status === 401 || error.response?.status === 403) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export default api;