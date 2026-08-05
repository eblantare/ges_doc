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

      // CORRECTION : 'roles' au lieu de 'role'
      console.log('Login réussi - Rôles:', response.roles);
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
        <div className="max-w-sm w-full p-6 bg-white rounded-xl shadow-2xl">

          {/* --- EN-TÊTE AVEC L'IMAGE (Chemin mis à jour) --- */}
          <div className="flex justify-center mb-4">
            <img
                src="/logo_pnlp.png"
                alt="Logo PNLP"
                className="h-20 w-auto object-contain"
            />
          </div>

          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Connexion</h2>
            <p className="mt-1 text-sm text-gray-500">Entrez vos identifiants pour accéder au système</p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            {error && (
                <div className="bg-red-50 border-l-4 border-red-500 text-red-700 px-3 py-2 rounded text-sm">
                  {error}
                </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                Nom d'utilisateur
              </label>
              <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-sm placeholder-gray-400"
                  placeholder="ex: admin"
                  required
                  disabled={loading}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                Mot de passe
              </label>
              <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-sm placeholder-gray-400"
                  placeholder="••••••••"
                  required
                  disabled={loading}
              />
            </div>

            <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed transition shadow-sm"
            >
              {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4}></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Connexion...
                  </>
              ) : (
                  'Se connecter'
              )}
            </button>

            <div className="flex justify-end">
              <button
                  type="button"
                  onClick={() => navigate('/forgot-password')}
                  className="text-xs text-blue-600 hover:text-blue-800 hover:underline transition"
              >
                Mot de passe oublié ?
              </button>
            </div>
          </form>

          <div className="mt-6 pt-4 border-t border-gray-200 text-center">
            <p className="text-[10px] text-gray-400 tracking-wider">
              Gestion Documentaire v1.0.0
            </p>
          </div>
        </div>
      </div>
  );
}