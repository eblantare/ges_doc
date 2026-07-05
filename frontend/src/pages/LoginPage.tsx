import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import authService from '../services/auth.service';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authService.login({ username, password });
      console.log('Login réussi - Rôle:', response.role);
      console.log('User stocké:', authService.getCurrentUser());
      
      // Redirection vers le dashboard
      window.location.href = '/dashboard';
    } catch (err) {
      console.error('Erreur:', err);
      
      if (err instanceof AxiosError) {
        if (err.response?.status === 401) {
          setError(err.response?.data || 'Nom d\'utilisateur ou mot de passe incorrect');
        } else if (err.code === 'ERR_NETWORK') {
          setError('Impossible de se connecter au serveur. Vérifiez que le backend est démarré sur le port 8080.');
        } else {
          setError('Erreur de connexion. Veuillez réessayer.');
        }
      } else {
        setError('Une erreur inattendue est survenue');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 to-blue-700">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-lg shadow-2xl">
        <div className="text-center">
          <div className="flex justify-center">
            <div className="bg-blue-100 p-4 rounded-full">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth={1.5}>
                <path d="M4 21h16M12 21v-8M8 21v-4M16 21v-4M12 3L3 8v3h18V8l-9-5z"/>
                <path d="M6 11v2M10 11v2M14 11v2M18 11v2"/>
              </svg>
            </div>
          </div>
          <h2 className="mt-4 text-3xl font-bold text-gray-900">Gestion Documentaire</h2>
          <p className="mt-2 text-sm text-gray-600">Connectez-vous à votre compte</p>
        </div>
        
        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nom d'utilisateur
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
              placeholder="Entrez votre nom d'utilisateur"
              required
              disabled={loading}
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mot de passe
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition"
              placeholder="Entrez votre mot de passe"
              required
              disabled={loading}
            />
          </div>
          
          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {loading ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4}></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Connexion en cours...
              </>
            ) : (
              'Se connecter'
            )}
          </button>
          
          <button
            type="button"
            onClick={() => navigate('/forgot-password')}
            className="w-full mt-2 text-sm text-blue-600 hover:text-blue-700 text-center"
          >
            Mot de passe oublié ?
          </button>
          
          <div className="text-center text-xs text-gray-500 pt-4">
            <p>Système de Gestion Documentaire</p>
            <p className="mt-1">Version 1.0.0</p>
          </div>
        </form>
      </div>
    </div>
  );
}