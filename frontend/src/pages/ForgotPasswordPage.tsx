import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import authService from '../services/auth.service';

type Step = 'email' | 'code' | 'reset';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await authService.forgotPassword(email);
      setSuccess(response.message);
      setStep('code');
    } catch (err) {
      if (err instanceof AxiosError) {
        setError(err.response?.data || 'Une erreur est survenue');
      } else {
        setError('Une erreur est survenue');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await authService.verifyCode(email, code);
      setStep('reset');
    } catch (err) {
      if (err instanceof AxiosError) {
        setError(err.response?.data || 'Code invalide');
      } else {
        setError('Code invalide');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    if (newPassword.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères');
      return;
    }

    if (!/[A-Z]/.test(newPassword)) {
      setError('Le mot de passe doit contenir au moins une majuscule');
      return;
    }

    if (!/[0-9]/.test(newPassword)) {
      setError('Le mot de passe doit contenir au moins un chiffre');
      return;
    }

    setLoading(true);

    try {
      await authService.resetPassword(email, code, newPassword, confirmPassword);
      setSuccess('Mot de passe réinitialisé avec succès !');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      if (err instanceof AxiosError) {
        setError(err.response?.data || 'Une erreur est survenue');
      } else {
        setError('Une erreur est survenue');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 to-blue-700">
        <div className="max-w-sm w-full p-6 bg-white rounded-xl shadow-2xl">

          {/* --- EN-TÊTE AVEC LE LOGO PNLP --- */}
          <div className="flex justify-center mb-4">
            <img
                src="/logo_pnlp.png"
                alt="Logo PNLP"
                className="h-20 w-auto object-contain"
            />
          </div>

          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Mot de passe oublié</h2>
            <p className="mt-1 text-sm text-gray-500">
              {step === 'email' && 'Entrez votre email pour réinitialiser votre mot de passe'}
              {step === 'code' && 'Entrez le code de vérification reçu par email'}
              {step === 'reset' && 'Créez votre nouveau mot de passe'}
            </p>
          </div>

          {error && (
              <div className="mb-4 bg-red-50 border-l-4 border-red-500 text-red-700 px-3 py-2 rounded text-sm">
                {error}
              </div>
          )}

          {success && (
              <div className="mb-4 bg-green-50 border-l-4 border-green-500 text-green-700 px-3 py-2 rounded text-sm">
                {success}
              </div>
          )}

          {step === 'email' && (
              <form className="space-y-4" onSubmit={handleSendCode}>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                    Adresse email
                  </label>
                  <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-sm placeholder-gray-400"
                      placeholder="votre@email.com"
                      required
                      disabled={loading}
                  />
                </div>
                <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-60 transition shadow-sm"
                >
                  {loading ? 'Envoi en cours...' : 'Envoyer le code'}
                </button>
                <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="w-full mt-2 text-sm text-blue-600 hover:text-blue-800 hover:underline transition"
                >
                  ← Retour à la connexion
                </button>
              </form>
          )}

          {step === 'code' && (
              <form className="space-y-4" onSubmit={handleVerifyCode}>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                    Code de vérification
                  </label>
                  <input
                      type="text"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-sm placeholder-gray-400 text-center font-mono tracking-widest"
                      placeholder="123456"
                      maxLength={6}
                      required
                      disabled={loading}
                  />
                  <p className="mt-1.5 text-xs text-gray-500">
                    Un code à 6 chiffres a été envoyé à <span className="font-semibold">{email}</span>
                  </p>
                </div>
                <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-60 transition shadow-sm"
                >
                  {loading ? 'Vérification...' : 'Vérifier le code'}
                </button>
                <button
                    type="button"
                    onClick={() => setStep('email')}
                    className="w-full mt-2 text-sm text-gray-500 hover:text-gray-700 hover:underline transition"
                >
                  Modifier l'email
                </button>
              </form>
          )}

          {step === 'reset' && (
              <form className="space-y-4" onSubmit={handleResetPassword}>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                    Nouveau mot de passe
                  </label>
                  <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-sm placeholder-gray-400"
                      placeholder="Minimum 8 caractères"
                      required
                      disabled={loading}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1">
                    Confirmer le mot de passe
                  </label>
                  <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-sm placeholder-gray-400"
                      placeholder="Répétez le mot de passe"
                      required
                      disabled={loading}
                  />
                </div>
                <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-md text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-60 transition shadow-sm"
                >
                  {loading ? 'Réinitialisation...' : 'Réinitialiser le mot de passe'}
                </button>
              </form>
          )}

          <div className="mt-6 pt-4 border-t border-gray-200 text-center">
            <p className="text-[10px] text-gray-400 tracking-wider">
              Gestion Documentaire v1.0.0
            </p>
          </div>
        </div>
      </div>
  );
}